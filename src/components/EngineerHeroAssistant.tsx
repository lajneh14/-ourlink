import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import facelessEngineerImg from '../assets/images/faceless_engineer_hero_1798494336429.jpg';
import {
  AcademicEvent,
  Category,
  DepartmentConfig,
  Resource,
  SiteConfig,
  SocialLink,
} from '../types';
import { sanitizeExternalUrl } from '../utils/sanitizeUrl';

export type AssistantActionType =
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

export interface AssistantAction {
  type: AssistantActionType;
  targetId: string;
  label: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  displayedText?: string;
  isTyping?: boolean;
  actions?: AssistantAction[];
  isError?: boolean;
}

interface FocusedItem {
  label: string;
  context?: string;
}

interface LongPressMenuState {
  x: number;
  y: number;
  item: FocusedItem;
}

interface HoldIndicatorState {
  x: number;
  y: number;
}

interface EngineerHeroAssistantProps {
  config: SiteConfig;
  currentView: string;
  departments: DepartmentConfig[];
  categories: Category[];
  resources: Resource[];
  events: AcademicEvent[];
  socialLinks: Array<Pick<SocialLink, 'id' | 'title' | 'url'> & { isActive?: boolean }>;
  hasMobileDock?: boolean;
  onExecuteAction: (action: AssistantAction) => void;
}

let hasPlayedCenterIntroThisLoad = false;
const SPLASH_INTRO_KEY = 'eng_portal_intro_seen_v2';
const LONG_PRESS_MS = 1000;
const HOLD_INDICATOR_DELAY_MS = 200;
const MOVE_CANCEL_PX = 12;

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'يا هلا! أنا المهندس المساعد — اسألني أي إشي عن الدراسة أو الأقسام أو الحاسبات، أو ضلك ضاغط ثانية على أي قسم بالموقع واضغط "اسأل المهندس".',
};

const QUICK_PROMPTS = [
  'كيفك يا مهندس؟',
  'كيف أحسب معدلي الجامعي؟',
  'كيف بتتحسب نقاط القروض والمنح؟',
  'شو أقرب مواعيد بالتقويم؟',
];

const collapseText = (raw: string | null | undefined, maxLen: number): string => {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
};

const extractElementContext = (startEl: EventTarget | null): FocusedItem | null => {
  if (!(startEl instanceof HTMLElement)) return null;

  // Find the most meaningful container up the DOM tree
  const container =
    startEl.closest<HTMLElement>(
      '[data-ask-label], .portal-card, article, [role="button"], button, a, section[id], li'
    ) || startEl;

  // Explicit attribute wins
  const explicitLabel = collapseText(container.getAttribute('data-ask-label'), 90);
  const explicitContext = collapseText(container.getAttribute('data-ask-context'), 220);
  if (explicitLabel) {
    return { label: explicitLabel, context: explicitContext || undefined };
  }

  // Prefer heading inside the pressed card/element
  const heading = container.querySelector<HTMLElement>('h1, h2, h3, h4');
  const headingText = collapseText(heading?.innerText || heading?.textContent, 90);
  const ariaLabel = collapseText(container.getAttribute('aria-label'), 90);
  const rawElText = collapseText(startEl.innerText || startEl.textContent, 90);
  const containerText = collapseText(container.innerText || container.textContent, 240);

  let label = '';
  if (container.matches('h1, h2, h3, h4, p')) {
    label = collapseText(container.innerText || container.textContent, 90);
  } else if (headingText) {
    label = headingText;
  } else if (ariaLabel && ariaLabel.length >= 2) {
    label = ariaLabel;
  } else if (rawElText && rawElText.length >= 2) {
    label = rawElText;
  } else if (containerText) {
    label = containerText.slice(0, 80);
  }

  if (!label || label.length < 2) return null;

  const context =
    containerText && containerText !== label ? containerText.slice(0, 220) : undefined;

  return { label, context };
};

export const EngineerHeroAssistant: React.FC<EngineerHeroAssistantProps> = ({
  config,
  currentView,
  departments,
  categories,
  resources,
  events,
  socialLinks,
  hasMobileDock = true,
  onExecuteAction,
}) => {
  const [introPhase, setIntroPhase] = useState<
    'waiting' | 'center' | 'shrinking' | 'docked'
  >(() => {
    if (typeof window === 'undefined') return 'docked';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return 'docked';
    }
    if (hasPlayedCenterIntroThisLoad) {
      return 'docked';
    }
    return 'waiting';
  });

  const [shrinkTransform, setShrinkTransform] = useState<string>(
    'translate(0px, -50%) scale(1)'
  );
  const [isOpen, setIsOpen] = useState(false);
  const [showCornerHint, setShowCornerHint] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [longPressMenu, setLongPressMenu] = useState<LongPressMenuState | null>(null);
  const [holdIndicator, setHoldIndicator] = useState<HoldIndicatorState | null>(null);

  const cornerBtnRef = useRef<HTMLButtonElement | null>(null);
  const introAvatarRef = useRef<HTMLButtonElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const shrinkStartedRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const isOpenRef = useRef(isOpen);
  const introPhaseRef = useRef(introPhase);
  const holdIndicatorRef = useRef(holdIndicator);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  useEffect(() => {
    introPhaseRef.current = introPhase;
  }, [introPhase]);
  useEffect(() => {
    holdIndicatorRef.current = holdIndicator;
  }, [holdIndicator]);

  // Clean up typewriter timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
    };
  }, []);

  // Middle-left entrance -> wait so user reads message -> shrink & glide to bottom-left corner
  const startShrinkToCorner = useCallback(() => {
    if (shrinkStartedRef.current) return;
    shrinkStartedRef.current = true;

    const btn = cornerBtnRef.current;
    const avatar = introAvatarRef.current;
    if (btn && avatar && typeof window !== 'undefined') {
      const targetRect = btn.getBoundingClientRect();
      const fromRect = avatar.getBoundingClientRect();
      const scale = Math.max(0.28, targetRect.width / Math.max(1, fromRect.width));
      const dx = targetRect.left - fromRect.left;
      const dy = targetRect.top - fromRect.top + (targetRect.height - fromRect.height) / 2;
      setShrinkTransform(`translate(${dx}px, calc(-50% + ${dy}px)) scale(${scale})`);
    }

    setIntroPhase('shrinking');
    window.setTimeout(() => {
      setIntroPhase('docked');
      setShowCornerHint(true);
    }, 760);
  }, []);

  useEffect(() => {
    if (introPhase !== 'waiting') return;
    let splashAlreadySeen = true;
    try {
      splashAlreadySeen = window.sessionStorage.getItem(SPLASH_INTRO_KEY) === '1';
    } catch {
      splashAlreadySeen = true;
    }
    const waitMs = splashAlreadySeen ? 350 : 1550;
    const t = window.setTimeout(() => {
      hasPlayedCenterIntroThisLoad = true;
      setIntroPhase('center');
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [introPhase]);

  useEffect(() => {
    if (introPhase !== 'center') return;
    const t = window.setTimeout(() => {
      startShrinkToCorner();
    }, 3200);
    return () => window.clearTimeout(t);
  }, [introPhase, startShrinkToCorner]);

  // Hide corner hint automatically after a few seconds or when opening chat
  useEffect(() => {
    if (!showCornerHint || isOpen) return;
    const t = window.setTimeout(() => setShowCornerHint(false), 6500);
    return () => window.clearTimeout(t);
  }, [showCornerHint, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setShowCornerHint(false);
      setLongPressMenu(null);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isLoading, isOpen]);

  // Global 1-second long-press listener anywhere on the portal (touch & mouse)
  useEffect(() => {
    let pressTimer: number | null = null;
    let indicatorTimer: number | null = null;
    let startX = 0;
    let startY = 0;
    let activePointerId: number | null = null;

    const clearTimers = () => {
      if (pressTimer) {
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
      if (indicatorTimer) {
        window.clearTimeout(indicatorTimer);
        indicatorTimer = null;
      }
      setHoldIndicator(null);
      activePointerId = null;
    };

    const isIgnoredTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return true;
      if (
        target.closest(
          '[data-ask-ignore="true"], input, textarea, select, option, [contenteditable="true"]'
        )
      ) {
        return true;
      }
      return false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isOpenRef.current) return;
      if (introPhaseRef.current === 'center' || introPhaseRef.current === 'shrinking') return;
      if (isIgnoredTarget(e.target)) return;

      clearTimers();
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      const targetEl = e.target;

      indicatorTimer = window.setTimeout(() => {
        setHoldIndicator({ x: startX, y: startY });
      }, HOLD_INDICATOR_DELAY_MS);

      pressTimer = window.setTimeout(() => {
        setHoldIndicator(null);
        const extracted = extractElementContext(targetEl);
        if (!extracted) return;

        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 700);

        try {
          navigator.vibrate?.(18);
        } catch {
          // ignore
        }

        const menuWidth = 228;
        const menuHeight = 104;
        const clampedX = Math.max(
          12,
          Math.min(startX - menuWidth / 2, window.innerWidth - menuWidth - 12)
        );
        const preferredY = startY - menuHeight - 18;
        const clampedY =
          preferredY >= 12
            ? preferredY
            : Math.min(startY + 22, window.innerHeight - menuHeight - 12);

        setLongPressMenu({
          x: clampedX,
          y: clampedY,
          item: extracted,
        });
      }, LONG_PRESS_MS);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_CANCEL_PX) {
        clearTimers();
      }
    };

    const onPointerUpOrCancel = () => {
      clearTimers();
    };

    const onClickCapture = (e: MouseEvent) => {
      if (!suppressNextClickRef.current) return;
      suppressNextClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
    };

    const onContextMenu = (e: MouseEvent) => {
      if (suppressNextClickRef.current || holdIndicatorRef.current) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLongPressMenu(null);
      }
    };

    const onScroll = () => {
      clearTimers();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', onPointerUpOrCancel, true);
    document.addEventListener('pointercancel', onPointerUpOrCancel, true);
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearTimers();
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', onPointerUpOrCancel, true);
      document.removeEventListener('pointercancel', onPointerUpOrCancel, true);
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const portalContext = useMemo(
    () => ({
      currentView,
      siteTitle: config.siteTitle || 'البوابة الرقمية للجنة كلية الهندسة',
      showGpa: config.showGpaCalculator !== false,
      showLoans: config.showLoansCalculator !== false,
      showCalendar: config.showAcademicCalendar !== false,
      departments: departments
        .filter((d) => d.isActive !== false)
        .slice(0, 24)
        .map((d) => ({
          id: d.id,
          name: d.name,
          description: (d.description || '').slice(0, 120),
          studies: Array.isArray(d.studies) ? d.studies.slice(0, 5) : [],
          subs: (d.subSpecializations || [])
            .filter((s) => s.isActive !== false)
            .map((s) => s.name)
            .slice(0, 8),
        })),
      categories: categories
        .filter((c) => c.isActive !== false)
        .slice(0, 28)
        .map((c) => ({
          id: c.id,
          name: c.name,
          description: (c.description || '').slice(0, 110),
        })),
      resources: resources
        .filter((r) => r.isAvailable !== false)
        .slice(0, 60)
        .map((r) => ({
          id: r.id,
          title: r.title,
          categoryId: r.categoryId,
          specialization: r.specialization || '',
          description: (r.description || '').slice(0, 100),
        })),
      events: events
        .filter((e) => e.isActive !== false)
        .slice(0, 16)
        .map((e) => ({
          title: e.title,
          targetDate: e.targetDate,
          description: (e.description || '').slice(0, 90),
        })),
      socialLinks: socialLinks
        .filter((s) => s.isActive !== false && Boolean(sanitizeExternalUrl(s.url)))
        .slice(0, 14)
        .map((s) => ({
          title: s.title,
          url: s.url,
        })),
    }),
    [categories, config, currentView, departments, events, resources, socialLinks]
  );

  // Smooth word-by-word talking reveal
  const animateReplyText = (msgId: string, fullText: string) => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const words = fullText.split(/(\s+)/);
    if (reducedMotion || words.length <= 6) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, displayedText: fullText, isTyping: false } : m
        )
      );
      return;
    }

    let idx = 0;
    const step = Math.max(2, Math.ceil(words.length / 24));
    typingTimerRef.current = window.setInterval(() => {
      idx += step;
      if (idx >= words.length) {
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? { ...m, displayedText: fullText, isTyping: false } : m
          )
        );
        return;
      }
      const chunk = words.slice(0, idx).join('');
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, displayedText: chunk, isTyping: true } : m))
      );
    }, 34);
  };

  const sendMessage = async (textOverride?: string, focusedItem?: FocusedItem) => {
    const trimmed = (textOverride ?? inputValue).trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 18000);

    try {
      const response = await fetch('/api/engineer-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          portalContext,
          focusedItem,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        actions?: AssistantAction[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'تعذّر الحصول على رد الآن، جرب كمان مرة.');
      }

      const replyText =
        data.reply || 'ما عندي معلومات كافية عن هاد الموضوع، جرب اسألني بشكل أوضح.';
      const msgId = `a_${Date.now()}`;
      const botMsg: ChatMessage = {
        id: msgId,
        role: 'assistant',
        text: replyText,
        displayedText: '',
        isTyping: true,
        actions: Array.isArray(data.actions) ? data.actions : [],
      };
      setMessages((prev) => [...prev, botMsg]);
      animateReplyText(msgId, replyText);
    } catch (err: unknown) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const errText = isAbort
        ? 'أخذ الرد وقت أطول من المعتاد، جرب ابعث سؤالك كمان مرة.'
        : err instanceof Error && err.message
        ? err.message
        : 'صار خلل بسيط بالاتصال الآن، جرب ابعث سؤالك كمان مرة.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: errText,
          displayedText: errText,
          isError: true,
        },
      ]);
    } finally {
      window.clearTimeout(abortTimer);
      setIsLoading(false);
    }
  };

  const handleAskFromLongPress = () => {
    if (!longPressMenu) return;
    const item = longPressMenu.item;
    setLongPressMenu(null);
    setIntroPhase('docked');
    setIsOpen(true);
    const question = `شو هو "${item.label}" وشرحلي عنه باختصار؟`;
    window.setTimeout(() => {
      void sendMessage(question, item);
    }, 80);
  };

  const handleActionClick = (action: AssistantAction) => {
    onExecuteAction(action);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const handleResetChat = () => {
    if (isLoading) return;
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setMessages([WELCOME_MESSAGE]);
    setInputValue('');
  };

  return (
    <div className="no-print" dir="rtl" data-ask-ignore="true">
      {/* حلقة التقدم الذهبية أثناء الضغط المطول (ثانية واحدة) */}
      {holdIndicator && (
        <div
          aria-hidden="true"
          data-ask-ignore="true"
          className="fixed z-[85] pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: holdIndicator.x, top: holdIndicator.y }}
        >
          <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90 drop-shadow-md">
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="rgba(255,252,246,0.35)"
              stroke="rgba(106,0,12,0.2)"
              strokeWidth="4"
            />
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="#FFA800"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={1}
              className="engineer-hold-ring"
            />
          </svg>
        </div>
      )}

      {/* قائمة خيار "اسأل المهندس" عند الضغط المطول ثانية على أي قسم أو عنصر */}
      {longPressMenu && (
        <>
          <div
            data-ask-ignore="true"
            className="fixed inset-0 z-[86]"
            onClick={() => setLongPressMenu(null)}
          />
          <div
            data-ask-ignore="true"
            role="dialog"
            aria-label="خيار سؤال المهندس"
            className="fixed z-[88] w-[228px] bg-[#FFFCF6] border-[1.5px] border-[#6A000C] rounded-2xl shadow-[0_18px_40px_-10px_rgba(46,0,5,0.38)] p-2.5 space-y-2 engineer-bubble-pop"
            style={{ left: longPressMenu.x, top: longPressMenu.y }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-full border border-[#FFA800] bg-[#FFFCF6] overflow-hidden shrink-0">
                  <img
                    src={facelessEngineerImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-top"
                    draggable={false}
                  />
                </div>
                <span className="text-[11.5px] font-bold text-[#1F0A0C] truncate">
                  {longPressMenu.item.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLongPressMenu(null)}
                aria-label="إغلاق"
                className="w-5 h-5 rounded-full text-[#6A000C]/65 hover:text-[#6A000C] hover:bg-[#6A000C]/10 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X strokeWidth={2.3} className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAskFromLongPress}
              className="w-full h-9 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-white text-[12.5px] font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageCircleQuestion strokeWidth={2.1} className="w-4 h-4 shrink-0" />
              <span>اسأل المهندس</span>
            </button>
          </div>
        </>
      )}

      {/* مشهد دخول البطل المهندس بنص الشاشة عاليسار مع تعتيم وغباش للخلفية ثم يصغر ويرجع للزاوية */}
      {(introPhase === 'center' || introPhase === 'shrinking') && (
        <div data-ask-ignore="true" className="fixed inset-0 z-[75] pointer-events-auto">
          {/* خلفية معتمة ومغبّشة أثناء ظهور المهندس */}
          <div
            onClick={startShrinkToCorner}
            className={`absolute inset-0 bg-[#160204]/60 backdrop-blur-md transition-opacity duration-500 ${
              introPhase === 'shrinking' ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          />

          {/* الشخصية بنص الشاشة عاليسار مع الرسالة طالعة منها نحو اليمين */}
          <div
            dir="ltr"
            className="fixed left-4 sm:left-10 md:left-16 top-1/2 z-[76] flex items-center gap-3.5 sm:gap-5 pointer-events-none"
            style={{
              transformOrigin: 'left center',
              transform:
                introPhase === 'shrinking'
                  ? shrinkTransform
                  : 'translate(0px, -50%) scale(1)',
              transition:
                introPhase === 'shrinking'
                  ? 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
            }}
          >
            {/* رسم شخصية المهندس بدون ملامح */}
            <button
              ref={introAvatarRef}
              type="button"
              onClick={() => {
                shrinkStartedRef.current = true;
                setIntroPhase('docked');
                setIsOpen(true);
              }}
              aria-label="اسأل المهندس المساعد"
              className={`pointer-events-auto w-[124px] h-[124px] sm:w-[162px] sm:h-[162px] rounded-full border-[4px] border-[#FFA800] bg-[#FFFCF6] shadow-[0_24px_60px_-8px_rgba(0,0,0,0.52)] overflow-hidden cursor-pointer shrink-0 ${
                introPhase === 'center' ? 'engineer-hero-bob' : ''
              }`}
            >
              <img
                src={facelessEngineerImg}
                alt="شخصية المهندس بدون ملامح"
                className="w-full h-full object-cover object-top select-none"
                draggable={false}
              />
            </button>

            {/* فقاعة الرسالة طالعة من المهندس نحو اليمين */}
            <button
              type="button"
              dir="rtl"
              onClick={() => {
                shrinkStartedRef.current = true;
                setIntroPhase('docked');
                setIsOpen(true);
              }}
              className={`pointer-events-auto relative max-w-[215px] sm:max-w-[300px] bg-[#FFFCF6] border-[2.5px] border-[#6A000C] rounded-2xl rounded-bl-sm px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_18px_38px_-10px_rgba(0,0,0,0.45)] cursor-pointer transition-all duration-250 hover:bg-[#F9F1E2] text-right ${
                introPhase === 'shrinking'
                  ? 'opacity-0 scale-75 pointer-events-none'
                  : 'opacity-100 scale-100 engineer-bubble-pop'
              }`}
            >
              <span
                aria-hidden="true"
                className="absolute -left-[9px] top-1/2 -translate-y-1/2 w-4 h-4 bg-[#FFFCF6] border-l-[2.5px] border-b-[2.5px] border-[#6A000C] rotate-45"
              />
              <p className="text-[14.5px] sm:text-[17px] font-black text-[#480008] leading-[1.45]">
                بدك أي إشي اسألني
              </p>
              <p className="mt-1 text-[11.5px] sm:text-[13px] font-bold text-[#6A000C] leading-[1.45]">
                ضل ضاغط لمدة ثانية على أي إشي بدك تسأل عنه
              </p>
            </button>
          </div>
        </div>
      )}

      {/* نافذة المحادثة التفاعلية */}
      {isOpen && (
        <section
          data-ask-ignore="true"
          aria-label="محادثة المهندس المساعد"
          className={`fixed inset-x-3 md:inset-x-auto md:left-6 md:bottom-[104px] md:w-[376px] z-50 flex flex-col max-h-[min(540px,68dvh)] md:max-h-[min(560px,74dvh)] bg-[#FFFCF6] border-[1.5px] border-[#6A000C] rounded-[22px] shadow-[0_22px_50px_-12px_rgba(46,0,5,0.34)] overflow-hidden animate-fadeIn ${
            hasMobileDock ? 'bottom-[154px]' : 'bottom-[84px]'
          }`}
        >
          {/* رأس المحادثة الخمري */}
          <div className="bg-[#480008] text-[#FFFCF6] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-full border-2 border-[#FFA800] bg-[#FFFCF6] overflow-hidden shrink-0 shadow-sm ${
                  isLoading ? 'engineer-talking-pulse' : ''
                }`}
              >
                <img
                  src={facelessEngineerImg}
                  alt="شخصية المهندس المساعد"
                  className="w-full h-full object-cover object-top"
                  draggable={false}
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-white leading-tight truncate">
                  المهندس المساعد
                </h2>
                <p className="text-[11px] font-medium text-[#FFFCF6]/80 truncate">
                  اسألني أو اضغط مطوّلاً على أي قسم
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                disabled={isLoading || messages.length <= 1}
                aria-label="بدء محادثة جديدة"
                title="محادثة جديدة"
                className="w-8 h-8 rounded-lg hover:bg-white/15 disabled:opacity-40 text-[#FFFCF6]/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw strokeWidth={2} className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="إغلاق المهندس المساعد"
                title="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-white/15 text-[#FFFCF6]/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X strokeWidth={2.1} className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* الرسائل */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#FFFCF6]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const shownText =
                !isUser && msg.displayedText !== undefined ? msg.displayedText : msg.text;
              const showActions = !isUser && !msg.isTyping && msg.actions && msg.actions.length > 0;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${
                    isUser ? 'justify-start' : 'justify-end flex-row-reverse'
                  }`}
                >
                  {!isUser && (
                    <div
                      className={`w-7 h-7 rounded-full border border-[#FFA800] bg-[#FFFCF6] overflow-hidden shrink-0 mb-0.5 ${
                        msg.isTyping ? 'engineer-talking-pulse' : ''
                      }`}
                    >
                      <img
                        src={facelessEngineerImg}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-cover object-top"
                        draggable={false}
                      />
                    </div>
                  )}

                  <div className="max-w-[82%] space-y-2">
                    <div
                      className={`px-3.5 py-2.5 text-[13px] leading-[1.65] font-medium whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#6A000C] text-white rounded-2xl rounded-br-sm'
                          : msg.isError
                          ? 'bg-[#FFF0F1] border border-[#B40014]/35 text-[#8A0010] rounded-2xl rounded-bl-sm'
                          : 'bg-[#F9F1E2] border border-[#6A000C]/30 text-[#1F0A0C] rounded-2xl rounded-bl-sm'
                      }`}
                    >
                      {shownText}
                      {msg.isTyping && (
                        <span
                          aria-hidden="true"
                          className="inline-block w-[2px] h-[14px] mr-1 bg-[#6A000C] align-middle animate-pulse"
                        />
                      )}
                    </div>

                    {showActions && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.actions!.map((act, i) => {
                          const isExternal = act.type === 'open_url';
                          return (
                            <button
                              key={`${msg.id}-act-${i}`}
                              type="button"
                              onClick={() => handleActionClick(act)}
                              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#6A000C] border border-[#6A000C] text-[#6A000C] hover:text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span>{act.label}</span>
                              {isExternal ? (
                                <ExternalLink strokeWidth={2} className="w-3 h-3 shrink-0" />
                              ) : (
                                <ArrowLeft strokeWidth={2.2} className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-end gap-2 justify-end flex-row-reverse">
                <div className="w-7 h-7 rounded-full border border-[#FFA800] bg-[#FFFCF6] overflow-hidden shrink-0 engineer-talking-pulse">
                  <img
                    src={facelessEngineerImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-top"
                    draggable={false}
                  />
                </div>
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#F9F1E2] border border-[#6A000C]/30 text-xs font-bold text-[#6A000C] inline-flex items-center gap-1.5">
                  <span>المهندس بيكتب</span>
                  <span className="inline-flex gap-0.5" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6A000C] animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6A000C] animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6A000C] animate-bounce [animation-delay:240ms]" />
                  </span>
                </div>
              </div>
            )}

            {/* اقتراحات سريعة في بداية المحادثة */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#F9F1E2] border border-[#6A000C]/30 text-[11.5px] font-bold text-[#480008] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* شريط كتابة السؤال */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-2.5 bg-[#F9F1E2]/70 border-t border-[#6A000C]/25 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              aria-label="اكتب سؤالك للمهندس المساعد"
              disabled={isLoading}
              maxLength={800}
              className="flex-1 min-w-0 h-[42px] px-3.5 rounded-xl bg-white border border-[#6A000C]/35 focus:border-[#6A000C] focus:outline-none text-[13px] font-medium text-[#1F0A0C] placeholder:text-[#7A696B]"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              aria-label="إرسال السؤال"
              className="h-[42px] w-[42px] shrink-0 rounded-xl bg-[#6A000C] hover:bg-[#480008] disabled:opacity-45 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send strokeWidth={2} className="w-4 h-4 -scale-x-100" />
            </button>
          </form>
        </section>
      )}

      {/* الزر العائم بالزاوية السفلية اليسرى */}
      <div
        data-ask-ignore="true"
        className={`fixed md:bottom-6 left-3 sm:left-6 z-40 flex items-end gap-2.5 ${
          hasMobileDock ? 'bottom-[86px]' : 'bottom-4'
        } ${
          introPhase === 'center' || introPhase === 'shrinking' || introPhase === 'waiting'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 transition-opacity duration-200'
        }`}
      >
        <button
          ref={cornerBtnRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'إغلاق المهندس المساعد' : 'تحدث مع المهندس المساعد'}
          aria-expanded={isOpen}
          className={`group relative w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-full border-[3px] border-[#FFA800] bg-[#FFFCF6] shadow-[0_10px_28px_-6px_rgba(72,0,8,0.42)] overflow-visible transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0 ${
            isOpen ? '' : 'engineer-hero-bob'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-[#FFFCF6]">
            <img
              src={facelessEngineerImg}
              alt="المهندس المساعد"
              className="w-full h-full object-cover object-top select-none"
              draggable={false}
            />
          </div>
          {isOpen && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#480008] border-2 border-[#FFA800] text-white flex items-center justify-center shadow"
            >
              <X strokeWidth={2.5} className="w-3.5 h-3.5" />
            </span>
          )}
        </button>

        {/* تلميح قصير بعد ما يصغر للزاوية */}
        {!isOpen && showCornerHint && introPhase === 'docked' && (
          <div
            onClick={() => setIsOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsOpen(true);
              }
            }}
            className="engineer-bubble-pop relative max-w-[208px] sm:max-w-[236px] bg-[#FFFCF6] border-[1.5px] border-[#6A000C] rounded-2xl rounded-br-sm px-3 py-2 pl-6 shadow-[0_12px_28px_-8px_rgba(72,0,8,0.28)] text-right cursor-pointer hover:bg-[#F9F1E2] transition-colors"
          >
            <span
              aria-hidden="true"
              className="absolute -right-[7px] bottom-3 w-3 h-3 bg-[#FFFCF6] border-r-[1.5px] border-t-[1.5px] border-[#6A000C] rotate-45"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowCornerHint(false);
              }}
              aria-label="إخفاء الرسالة"
              className="absolute top-1 left-1 w-5 h-5 rounded-full text-[#6A000C]/65 hover:text-[#6A000C] hover:bg-[#6A000C]/10 flex items-center justify-center cursor-pointer"
            >
              <X strokeWidth={2.3} className="w-3 h-3" />
            </button>
            <p className="text-[11.5px] sm:text-[12px] font-bold text-[#1F0A0C] leading-[1.5]">
              بدك أي إشي؟ اسألني أو ضلك ضاغط ثانية على أي قسم!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
