import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  BrainCircuit,
  Clapperboard,
  Compass,
  Cpu,
  Eraser,
  FileSearch,
  FolderKanban,
  Gem,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LineChart,
  Megaphone,
  MessageSquareCode,
  Palette,
  PenTool,
  Rocket,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Video,
  Wand2
} from 'lucide-react';

const TOOL_ICON_RULES = [
  { match: ['semrush'], Icon: TrendingUp, color: '#FF6B35', bg: 'rgba(255, 107, 53, 0.14)', border: 'rgba(255, 107, 53, 0.35)' },
  { match: ['ahrefs'], Icon: BarChart3, color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  { match: ['claude'], Icon: BrainCircuit, color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.35)' },
  { match: ['chatgpt', 'openai', 'gpt'], Icon: Bot, color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.35)' },
  { match: ['midjourney'], Icon: Wand2, color: '#C084FC', bg: 'rgba(192, 132, 252, 0.14)', border: 'rgba(192, 132, 252, 0.35)' },
  { match: ['grok'], Icon: Cpu, color: '#E2E8F0', bg: 'rgba(226, 232, 240, 0.12)', border: 'rgba(226, 232, 240, 0.3)' },
  { match: ['perplexity'], Icon: Compass, color: '#22D3EE', bg: 'rgba(34, 211, 238, 0.14)', border: 'rgba(34, 211, 238, 0.35)' },
  { match: ['freepik'], Icon: ImageIcon, color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.14)', border: 'rgba(96, 165, 250, 0.35)' },
  { match: ['envato'], Icon: Layers, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.38)' },
  { match: ['canva'], Icon: Palette, color: '#2DD4BF', bg: 'rgba(45, 212, 191, 0.14)', border: 'rgba(45, 212, 191, 0.35)' },
  { match: ['magnific'], Icon: Sparkles, color: '#E879F9', bg: 'rgba(232, 121, 249, 0.14)', border: 'rgba(232, 121, 249, 0.35)' },
  { match: ['helium'], Icon: ShoppingBag, color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  { match: ['ubersuggest', 'uber'], Icon: LineChart, color: '#FB923C', bg: 'rgba(251, 146, 60, 0.14)', border: 'rgba(251, 146, 60, 0.35)' },
  { match: ['spyfu', 'moz'], Icon: FileSearch, color: '#A3E635', bg: 'rgba(163, 230, 53, 0.14)', border: 'rgba(163, 230, 53, 0.35)' },
  { match: ['runway', 'sora', 'kling', 'video', 'capcut'], Icon: Clapperboard, color: '#F472B6', bg: 'rgba(244, 114, 182, 0.14)', border: 'rgba(244, 114, 182, 0.35)' },
  { match: ['clear', 'cookie'], Icon: Eraser, color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.14)', border: 'rgba(251, 191, 36, 0.35)' },
  { match: ['grammarly', 'quillbot', 'jasper', 'copy'], Icon: PenTool, color: '#34D399', bg: 'rgba(52, 211, 153, 0.14)', border: 'rgba(52, 211, 153, 0.35)' },
  { match: ['udemy', 'coursera', 'skillshare'], Icon: Gem, color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.14)', border: 'rgba(167, 139, 250, 0.35)' },
  { match: ['placeit', 'figma', 'adobe'], Icon: PenTool, color: '#FB7185', bg: 'rgba(251, 113, 133, 0.14)', border: 'rgba(251, 113, 133, 0.35)' }
];

const CATEGORY_ICON_RULES = {
  ALL: { Icon: LayoutGrid, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.38)' },
  AI: { Icon: BrainCircuit, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.35)' },
  SEO: { Icon: TrendingUp, color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  DESIGN: { Icon: Palette, color: '#C084FC', bg: 'rgba(192, 132, 252, 0.14)', border: 'rgba(192, 132, 252, 0.35)' },
  VIDEO: { Icon: Video, color: '#F472B6', bg: 'rgba(244, 114, 182, 0.14)', border: 'rgba(244, 114, 182, 0.35)' },
  ASSETS: { Icon: Layers, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.35)' },
  'E-COMMERCE': { Icon: ShoppingBag, color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  GENERAL: { Icon: Globe, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.35)' }
};

export function getToolVisual(name = '', category = '') {
  const key = `${name} ${category}`.toLowerCase();
  const matched = TOOL_ICON_RULES.find((rule) => rule.match.some((m) => key.includes(m)));
  if (matched) return matched;
  const catKey = String(category || 'GENERAL').toUpperCase();
  return CATEGORY_ICON_RULES[catKey] || {
    Icon: Rocket,
    color: '#B8FF3B',
    bg: 'rgba(184, 255, 59, 0.14)',
    border: 'rgba(184, 255, 59, 0.35)'
  };
}

export function getCategoryVisual(category = 'ALL') {
  const catKey = String(category || 'ALL').toUpperCase();
  if (CATEGORY_ICON_RULES[catKey]) return CATEGORY_ICON_RULES[catKey];
  if (catKey.includes('MARKETING')) return { Icon: Megaphone, color: '#FB923C', bg: 'rgba(251, 146, 60, 0.14)', border: 'rgba(251, 146, 60, 0.35)' };
  if (catKey.includes('WRITE') || catKey.includes('TEXT')) return { Icon: MessageSquareCode, color: '#34D399', bg: 'rgba(52, 211, 153, 0.14)', border: 'rgba(52, 211, 153, 0.35)' };
  if (catKey.includes('SECURITY')) return { Icon: ShieldCheck, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.35)' };
  if (catKey.includes('SEARCH')) return { Icon: Search, color: '#22D3EE', bg: 'rgba(34, 211, 238, 0.14)', border: 'rgba(34, 211, 238, 0.35)' };
  return { Icon: FolderKanban, color: '#B8FF3B', bg: 'rgba(184, 255, 59, 0.14)', border: 'rgba(184, 255, 59, 0.35)' };
}

export function ToolIconBadge({ name = '', category = '', size = 44, iconSize = 20, radius = 13 }) {
  const { Icon, color, bg, border } = getToolVisual(name, category);
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        background: `radial-gradient(circle at 30% 25%, ${bg}, rgba(10, 11, 10, 0.92))`,
        border: `1px solid ${border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        flexShrink: 0,
        boxShadow: `0 8px 22px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)`
      }}
    >
      <Icon size={iconSize} strokeWidth={2.1} />
    </div>
  );
}
