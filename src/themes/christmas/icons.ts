// 크리스마스 우표에 들어가는 그림 열두 개와 우표 열두 종의 색. 60x60 좌표의 path와 채움색이다.
export type IconName = 'tree' | 'gift' | 'cane' | 'star' | 'sock' | 'house' | 'bell' | 'mitten' | 'snow' | 'candle' | 'mug' | 'wreath';

export const ICONS: Record<IconName, [path: string, fill: string][]> = {
  tree: [
    ['M30 8L42 24H36L46 38H38L50 52H10L22 38H14L24 24H18Z', '#3F6B4F'],
    ['M26 52h8v6h-8z', '#6B4A36'],
    ['M30 2l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z', '#E3A93B'],
    ['M24 30a2 2 0 1 0 4 0a2 2 0 1 0-4 0M34 43a2 2 0 1 0 4 0a2 2 0 1 0-4 0M20 46a2 2 0 1 0 4 0a2 2 0 1 0-4 0', '#C23B34'],
  ],
  gift: [
    ['M12 26h36v26H12z', '#C23B34'],
    ['M9 18h42v9H9z', '#9E2A26'],
    ['M27 18h6v34h-6z', '#FBF6EA'],
    ['M30 18c-8-12-18-4-10 0zM30 18c8-12 18-4 10 0z', '#3F6B4F'],
  ],
  cane: [
    ['M22 54V22a11 11 0 0 1 22 0v4h-8v-4a3 3 0 0 0-6 0V54z', '#C23B34'],
    ['M22 32l8-4v5l-8 4zM22 44l8-4v5l-8 4zM36.5 11.5l6 5-2.5 3-6-5z', '#FBF6EA'],
  ],
  star: [
    ['M30 6l6.5 14.5 15.5 1.8-11.6 10.6 3.2 15.6-13.6-8-13.6 8 3.2-15.6L8 22.3l15.5-1.8z', '#E3A93B'],
  ],
  sock: [
    ['M22 10h16v22l10 8a7 7 0 0 1-4 12H32a10 10 0 0 1-10-10z', '#C23B34'],
    ['M20 6h20v10H20z', '#FBF6EA'],
  ],
  house: [
    ['M14 30h32v24H14z', '#C23B34'],
    ['M6 33L30 10l24 23z', '#FBF6EA'],
    ['M26 40h8v14h-8z', '#3F6B4F'],
    ['M17 36h6v6h-6zM37 36h6v6h-6z', '#E3A93B'],
  ],
  bell: [
    ['M30 8a4 4 0 0 1 4 4c8 3 10 12 10 22l5 8H11l5-8c0-10 2-19 10-22a4 4 0 0 1 4-4z', '#E3A93B'],
    ['M25 46a5 5 0 0 0 10 0z', '#C23B34'],
  ],
  mitten: [
    ['M20 22a10 10 0 0 1 20 0v20H20z', '#3E5C7A'],
    ['M40 27a5 5 0 0 1 8 5l-8 8z', '#3E5C7A'],
    ['M18 42h24v10H18z', '#FBF6EA'],
  ],
  snow: [
    ['M28.5 8h3v44h-3zM8 28.5h44v3H8zM13.4 15.5l2.1-2.1 31.1 31.1-2.1 2.1zM44.5 13.4l2.1 2.1-31.1 31.1-2.1-2.1z', '#FBF6EA'],
  ],
  candle: [
    ['M25 24h10v28H25z', '#FBF6EA'],
    ['M30 7c5 6 5 10 0 15c-5-5-5-9 0-15z', '#E3A93B'],
    ['M18 52h24v4H18z', '#6B4A36'],
  ],
  mug: [
    ['M16 22h26v22a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z', '#C23B34'],
    ['M42 28h4a6 6 0 0 1 0 12h-4v-4h3a2 2 0 0 0 0-4h-3z', '#C23B34'],
    ['M20 15h8v7h-8zM30 14h8v8h-8z', '#FBF6EA'],
  ],
  wreath: [
    ['M30 10a20 20 0 1 0 .01 0zM30 21a9 9 0 1 1-.01 0z', '#3F6B4F'],
    ['M30 13l-9-6v12zM30 13l9-6v12z', '#C23B34'],
  ],
};

export type Skin = { icon: IconName; panel: string; ink: string; caption: string };

/** 칸 순서대로 돌려 쓴다 */
export const SKINS: Skin[] = [
  { icon: 'tree', panel: '#F3B3A6', ink: '#3A211C', caption: 'Hello!' },
  { icon: 'mug', panel: '#EDB54A', ink: '#3A211C', caption: 'Cocoa' },
  { icon: 'cane', panel: '#2F6B4F', ink: '#FBF3E1', caption: 'Ho Ho Ho' },
  { icon: 'wreath', panel: '#F0DDB4', ink: '#3A211C', caption: 'Noel' },
  { icon: 'mitten', panel: '#B9A8D8', ink: '#3A211C', caption: 'Warm' },
  { icon: 'star', panel: '#2B3A67', ink: '#FBF3E1', caption: 'Wish' },
  { icon: 'sock', panel: '#7FB5A5', ink: '#3A211C', caption: 'Cozy' },
  { icon: 'candle', panel: '#4A6E94', ink: '#FBF3E1', caption: 'Peace' },
  { icon: 'house', panel: '#F3B3A6', ink: '#3A211C', caption: 'Home' },
  { icon: 'bell', panel: '#2F6B4F', ink: '#FBF3E1', caption: 'Ding dong' },
  { icon: 'snow', panel: '#2B3A67', ink: '#FBF3E1', caption: 'Snow day' },
  { icon: 'gift', panel: '#7FB5A5', ink: '#3A211C', caption: 'Joy' },
];
