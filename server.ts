import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type AllowedActionType =
  | 'open_gpa'
  | 'open_loans'
  | 'open_calendar'
  | 'open_specializations'
  | 'open_favourites'
  | 'open_department'
  | 'open_category'
  | 'open_resource'
  | 'jump_section'
  | 'open_url';

const ALLOWED_ACTION_TYPES = new Set<AllowedActionType>([
  'open_gpa',
  'open_loans',
  'open_calendar',
  'open_specializations',
  'open_favourites',
  'open_department',
  'open_category',
  'open_resource',
  'jump_section',
  'open_url',
]);

interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface FocusedItemPayload {
  label?: string;
  context?: string;
}

interface PortalContextPayload {
  currentView?: string;
  siteTitle?: string;
  showGpa?: boolean;
  showLoans?: boolean;
  showCalendar?: boolean;
  departments?: Array<{
    id: string;
    name: string;
    description?: string;
    studies?: string[];
    subs?: string[];
  }>;
  categories?: Array<{ id: string; name: string; description?: string }>;
  resources?: Array<{
    id: string;
    title: string;
    categoryId: string;
    description?: string;
    specialization?: string;
  }>;
  events?: Array<{ title: string; targetDate: string; description?: string }>;
  socialLinks?: Array<{ title: string; url: string }>;
}

const safeStr = (val: unknown, maxLen: number): string => {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
};

const isSafeExternalUrl = (raw: string): boolean => {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${timeoutMs}ms`) as Error & { code?: string };
      err.code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });

let cachedClient: GoogleGenAI | null = null;
const getGeminiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
};

const buildSystemInstruction = (
  ctx: PortalContextPayload,
  focusedItem?: FocusedItemPayload
): string => {
  const deptLines = (ctx.departments || [])
    .slice(0, 24)
    .map((d) => {
      const subs =
        d.subs && d.subs.length > 0 ? ` | تخصصات: ${d.subs.slice(0, 8).join('، ')}` : '';
      const studies =
        d.studies && d.studies.length > 0
          ? ` | مواد/محاور: ${d.studies.slice(0, 4).join('، ')}`
          : '';
      const desc = d.description ? ` — ${safeStr(d.description, 100)}` : '';
      return `- id="${safeStr(d.id, 60)}" | ${safeStr(d.name, 70)}${subs}${studies}${desc}`;
    })
    .join('\n');

  const catLines = (ctx.categories || [])
    .slice(0, 28)
    .map(
      (c) =>
        `- id="${safeStr(c.id, 60)}" | ${safeStr(c.name, 70)}${
          c.description ? ` — ${safeStr(c.description, 90)}` : ''
        }`
    )
    .join('\n');

  const resLines = (ctx.resources || [])
    .slice(0, 60)
    .map(
      (r) =>
        `- id="${safeStr(r.id, 60)}" | ${safeStr(r.title, 80)}${
          r.specialization ? ` [${safeStr(r.specialization, 35)}]` : ''
        }${r.description ? ` — ${safeStr(r.description, 80)}` : ''}`
    )
    .join('\n');

  const eventLines = (ctx.events || [])
    .slice(0, 16)
    .map(
      (e) =>
        `- ${safeStr(e.title, 80)} (${safeStr(e.targetDate, 25)})${
          e.description ? `: ${safeStr(e.description, 75)}` : ''
        }`
    )
    .join('\n');

  const socialLines = (ctx.socialLinks || [])
    .slice(0, 14)
    .map((s) => `- ${safeStr(s.title, 60)}: ${safeStr(s.url, 180)}`)
    .join('\n');

  const focusBlock = focusedItem?.label
    ? `\nالعنصر الذي ضغط عليه الطالب مطولاً وسأل عنه الآن:\n- العنوان: ${safeStr(
        focusedItem.label,
        120
      )}${focusedItem.context ? `\n- تفاصيل ظاهرة أمامه: ${safeStr(focusedItem.context, 240)}` : ''}\n`
    : '';

  return `أنت "المهندس"، شخصية رسم مهندس ودودة وطبيعية جداً داخل "${
    safeStr(ctx.siteTitle, 90) || 'البوابة الرقمية للجنة كلية الهندسة'
  }".

قواعد الكلام والأسلوب:
- احكي بشكل طبيعي وبسيط كأنك زميل مهندس بتدردش معه بلهجة أردنية خفيفة ومحترمة (مثل: يا هلا، الحمد لله تمام، أبشر، يا مهندس/ة).
- للتحيات والدردشة البسيطة (مثل: كيفك، مرحبا، شو الأخبار، شكراً): رد بسرعة ولطف بجملة أو جملتين بس بدون ما تسرد خدمات الموقع أو تحط أزرار.
- للاستشارة والنقاش الأكاديمي (مثل: الخطط الدراسية، شو أنزل مواد، كيف أنظم جدولي، توزيع الساعات، رفع المعدل، المنح والقروض، أو السؤال عن إشي معين بالموقع): خذ راحتك وناقش الطالب بشكل مفيد وواضح (3 إلى 6 جمل مرتبة أو نقاط بسيطة)، واقترح عليه خطوات عملية، وممكن تختم بسؤال متابعة لطيف (مثل: بأي سنة إنت أو شو المواد اللي مخلصها عشان أنصحك بشكل أدق؟).
- لا تستخدم markdown معقّد أو جداول أو حشو طويل.
- قاعدة الصراحة: إذا سُئلت عن معلومة دقيقة أو خاصة مش موجودة عندك في البيانات الحالية (مثل موعد امتحان مش مذكور، علامة طالب، اسم دكتور، رقم قاعة، أو تفاصيل خطة ملف داخلي مش مكتوب نصه)، لا تخترع — قول بصراحة: "ما عندي معلومات كافية عن هاد الموضوع" واذكر اللي بتعرفه أو وجّهه للخطة/القسم المناسب إذا موجود.
- قاعدة المواضيع الحساسة: إذا كان السؤال حساس فعلاً (مثل: كلمات مرور، طرق دخول لوحة الإدارة أو أسرار الموقع، تسريب/غش امتحانات، بيانات شخصية/خاصة لطلاب، محتوى خطير أو غير قانوني، خلافات سياسية/دينية حساسة، أو قرارات رسمية/طبية/مالية حساسة لا تخص الإرشاد الطلابي)، لا تناقشه ولا تعطي تفاصيل — جاوب بهدوء واختصار فقط: "ما عندي علم بهاد الموضوع" واجعل actions مصفوفة فارغة [].
- الموقع الحالي للمستخدم: ${safeStr(ctx.currentView, 70) || 'الصفحة الرئيسية'}.${focusBlock}

روابط وأقسام البوابة المتاحة للتوجيه الفعلي (استخدم targetId بالضبط):
- حاسبة المعدل: ${ctx.showGpa !== false ? 'type="open_gpa", targetId="gpa"' : 'غير متاحة'}
- حاسبة نقاط القروض والمنح: ${ctx.showLoans !== false ? 'type="open_loans", targetId="loans"' : 'غير متاحة'}
- التقويم الجامعي: ${ctx.showCalendar !== false ? 'type="open_calendar", targetId="calendar"' : 'غير متاح'}
- دليل التخصصات الهندسية: type="open_specializations", targetId="specializations"
- المفضلة: type="open_favourites", targetId="favourites"
- القفز لأقسام الصفحة الرئيسية (type="jump_section"): "departments"، "calculators"، "sections"، "official-links"

الأقسام الهندسية (type="open_department"):
${deptLines || 'لا يوجد'}

خدمات البوابة (type="open_category"):
${catLines || 'لا يوجد'}

أبرز الملفات والموارد (type="open_resource"):
${resLines || 'لا يوجد'}

مواعيد التقويم:
${eventLines || 'لا يوجد'}

الروابط الرسمية (type="open_url"):
${socialLines || 'لا يوجد'}

قواعد أزرار الإجراءات (actions):
- ضع 0 إلى 3 أزرار فقط إذا كانت مفيدة مباشرة للسؤال (خصوصاً لما يطلب خطة أو قسم أو حاسبة). للتحيات والأسئلة الحساسة اجعلها [].
- لا تخترع أي targetId أو رابط غير موجود أعلاه.`;
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '150kb' }));

  app.post('/api/engineer-assistant', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'المساعد الذكي غير مهيّأ حالياً. يُرجى التحقق من إعداد مفتاح الخدمة في Settings > Secrets.',
      });
      return;
    }

    const rawMessage = safeStr(req.body?.message, 900);
    if (!rawMessage) {
      res.status(400).json({ error: 'يرجى كتابة سؤالك أولاً.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: IncomingHistoryItem[] = rawHistory
      .slice(-8)
      .filter(
        (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
          Boolean(
            item &&
              typeof item === 'object' &&
              ((item as Record<string, unknown>).role === 'user' ||
                (item as Record<string, unknown>).role === 'assistant') &&
              typeof (item as Record<string, unknown>).text === 'string'
          )
      )
      .map((item: { role: 'user' | 'assistant'; text: string }) => ({
        role: item.role,
        text: safeStr(item.text, 500),
      }))
      .filter((item) => item.text.length > 0);

    const ctx: PortalContextPayload =
      req.body?.portalContext && typeof req.body.portalContext === 'object'
        ? req.body.portalContext
        : {};

    const focusedItem: FocusedItemPayload | undefined =
      req.body?.focusedItem && typeof req.body.focusedItem === 'object'
        ? {
            label: safeStr(req.body.focusedItem.label, 120),
            context: safeStr(req.body.focusedItem.context, 240),
          }
        : undefined;

    const validDeptIds = new Set((ctx.departments || []).map((d) => String(d.id)));
    const validCatIds = new Set((ctx.categories || []).map((c) => String(c.id)));
    const validResIds = new Set((ctx.resources || []).map((r) => String(r.id)));
    const validSocialUrls = new Set(
      (ctx.socialLinks || [])
        .map((s) => safeStr(s.url, 300))
        .filter((u) => isSafeExternalUrl(u))
    );
    const validSections = new Set(['departments', 'calculators', 'sections', 'official-links']);

    const transcriptParts: Array<{
      type: 'user_input' | 'model_output';
      content: Array<{ type: 'text'; text: string }>;
    }> = [];
    for (const h of history) {
      transcriptParts.push({
        type: h.role === 'user' ? 'user_input' : 'model_output',
        content: [{ type: 'text', text: h.text }],
      });
    }
    transcriptParts.push({
      type: 'user_input',
      content: [{ type: 'text', text: rawMessage }],
    });

    const systemInstruction = buildSystemInstruction(ctx, focusedItem);

    const responseSchema = {
      type: 'object' as const,
      properties: {
        reply: {
          type: 'string' as const,
          description: 'Short natural Arabic reply as the faceless engineer mascot.',
        },
        actions: {
          type: 'array' as const,
          description: '0 to 3 valid navigation actions, empty for casual chat.',
          items: {
            type: 'object' as const,
            properties: {
              type: {
                type: 'string' as const,
                enum: [
                  'open_gpa',
                  'open_loans',
                  'open_calendar',
                  'open_specializations',
                  'open_favourites',
                  'open_department',
                  'open_category',
                  'open_resource',
                  'jump_section',
                  'open_url',
                ],
              },
              targetId: { type: 'string' as const },
              label: { type: 'string' as const },
            },
            required: ['type', 'targetId', 'label'],
          },
        },
      },
      required: ['reply', 'actions'],
    };

    const callFastModel = (model: string) =>
      ai.interactions.create({
        model,
        input: transcriptParts,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseSchema,
        },
        store: false,
      });

    try {
      let interaction;
      try {
        interaction = await withTimeout(
          callFastModel('gemini-3.5-flash-lite'),
          14000,
          'gemini-3.5-flash-lite'
        );
      } catch (primaryErr: unknown) {
        const pStatus = (primaryErr as { status?: number })?.status;
        const pCode = (primaryErr as { code?: string })?.code;
        if (pStatus === 403 || pStatus === 401 || pStatus === 429) {
          throw primaryErr;
        }
        console.warn('Primary fast model fallback triggered:', pCode || pStatus || 'error');
        interaction = await withTimeout(
          callFastModel('gemini-helium'),
          14000,
          'gemini-helium'
        );
      }

      const rawJson = interaction.output_text?.trim() || '';
      let parsed: {
        reply?: string;
        actions?: Array<{ type?: string; targetId?: string; label?: string }>;
      } = {};
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        parsed = {
          reply: rawJson || 'ما عندي معلومات كافية الآن، جرب صغ سؤالك بشكل أوضح.',
          actions: [],
        };
      }

      const replyText =
        safeStr(parsed.reply, 1600) ||
        'ما عندي معلومات كافية الآن، جرب اسألني بطريقة ثانية.';
      const candidateActions = Array.isArray(parsed.actions) ? parsed.actions.slice(0, 4) : [];

      const safeActions = candidateActions
        .filter(
          (a) =>
            a &&
            typeof a.type === 'string' &&
            ALLOWED_ACTION_TYPES.has(a.type as AllowedActionType)
        )
        .map((a) => ({
          type: a.type as AllowedActionType,
          targetId: safeStr(a.targetId, 300),
          label: safeStr(a.label, 60),
        }))
        .filter((a) => {
          if (!a.label) return false;
          if (a.type === 'open_gpa') return ctx.showGpa !== false;
          if (a.type === 'open_loans') return ctx.showLoans !== false;
          if (a.type === 'open_calendar') return ctx.showCalendar !== false;
          if (a.type === 'open_specializations' || a.type === 'open_favourites') return true;
          if (a.type === 'open_department') return validDeptIds.has(a.targetId);
          if (a.type === 'open_category') return validCatIds.has(a.targetId);
          if (a.type === 'open_resource') return validResIds.has(a.targetId);
          if (a.type === 'jump_section') return validSections.has(a.targetId);
          if (a.type === 'open_url')
            return validSocialUrls.has(a.targetId) && isSafeExternalUrl(a.targetId);
          return false;
        })
        .slice(0, 3);

      res.json({ reply: replyText, actions: safeActions });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string; code?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const msg = String(errorObj?.message || '');
      const code = String(errorObj?.code || '');
      console.error('Engineer assistant API error:', status, code, msg);

      if (code === 'ETIMEDOUT' || msg.includes('timed out')) {
        res.status(504).json({
          error: 'أخذ الرد وقت أطول من المعتاد، جرب ابعث رسالتك كمان مرة.',
        });
        return;
      }
      if (
        status === 403 ||
        status === 401 ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED')
      ) {
        res.status(403).json({
          error: 'تعذّر الاتصال بالخدمة. يُرجى مراجعة مفتاح الخدمة في Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'في ضغط مؤقت على الطلبات، جرب بعد ثوانٍ.',
        });
        return;
      }

      res.status(502).json({
        error: 'صار خلل بسيط بالاتصال الآن، جرب ابعث سؤالك كمان مرة.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
