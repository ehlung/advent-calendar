import { describe, expect, it } from 'vitest';
import { byteLength, clampChars, countChars, normalizeText } from './text';

describe('countChars', () => {
  it('보이는 글자 하나를 1자로 센다', () => {
    expect(countChars('가')).toBe(1);
    expect(countChars('😀')).toBe(1);
    expect(countChars('❤️')).toBe(1);
    expect(countChars('🇰🇷')).toBe(1);
    expect(countChars('👨‍👩‍👧‍👦')).toBe(1);
  });

  it('공백과 줄 바꿈도 센다', () => {
    expect(countChars('가 나')).toBe(3);
    expect(countChars('가\n나')).toBe(3);
    expect(countChars('')).toBe(0);
  });
});

describe('clampChars', () => {
  it('상한을 넘는 뒤쪽을 잘라 낸다', () => {
    expect(clampChars('가나다라', 2)).toBe('가나');
    expect(clampChars('가👨‍👩‍👧‍👦나', 2)).toBe('가👨‍👩‍👧‍👦');
    expect(clampChars('가나', 5)).toBe('가나');
    expect(clampChars('가나', 0)).toBe('');
  });
});

describe('normalizeText', () => {
  it('줄 바꿈을 한 가지로 맞춘다', () => {
    expect(normalizeText('가\r\n나\r다')).toBe('가\n나\n다');
    expect(countChars(normalizeText('가\r\n나'))).toBe(3);
  });
});

describe('byteLength', () => {
  it('UTF-8 바이트 수를 센다', () => {
    expect(byteLength('a')).toBe(1);
    expect(byteLength('가')).toBe(3);
    expect(byteLength('👨‍👩‍👧‍👦')).toBe(25);
  });
});
