const adjectives = [
  '隐匿的', '神秘的', '沉默的', '暗夜的', '迷雾中的',
  '星辰下的', '幽灵般的', '无名的', '漂泊的', '深渊的',
  '月光下的', '远方的', '孤独的', '自由的', '狂野的',
  '冰冷的', '炽热的', '永恒的', '虚空的', '混沌的'
];

const nouns = [
  '熊猫', '凤凰', '独角兽', '黑猫', '白狼',
  '飞鹰', '蓝鲸', '火狐', '雪豹', '夜莺',
  '龙', '麒麟', '玄武', '朱雀', '白虎',
  '游侠', '刺客', '旅者', '行者', '隐士'
];

export function generateNickname() {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const suffix = Math.floor(Math.random() * 100);
  return `${adj}${noun}#${suffix.toString().padStart(2, '0')}`;
}
