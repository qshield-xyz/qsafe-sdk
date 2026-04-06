// QuantumSafe SDK 단위 테스트
import { QuantumSafe } from '../src/client';

describe('QuantumSafe SDK', () => {
  // ── 초기화 테스트 ──

  test('apiKey 없이 초기화하면 에러 발생', () => {
    expect(() => new QuantumSafe({ apiKey: '' })).toThrow('apiKey는 필수');
  });

  test('기본 baseUrl이 설정됨', () => {
    const qs = new QuantumSafe({ apiKey: 'qs_sec_test_123' });
    expect(qs.baseUrl).toBe('https://api.qsafe.dev');
  });

  test('커스텀 baseUrl 설정', () => {
    const qs = new QuantumSafe({
      apiKey: 'qs_sec_test_123',
      baseUrl: 'http://localhost:8000/',
    });
    // 후행 슬래시 제거 확인
    expect(qs.baseUrl).toBe('http://localhost:8000');
  });

  // ── 로컬 키 생성 테스트 ──

  describe('keys.generate()', () => {
    const qs = new QuantumSafe({ apiKey: 'qs_sec_test_123' });

    test('기본 알고리즘(ml-dsa-65) 키 생성', async () => {
      const keyPair = await qs.keys.generate();
      expect(keyPair.algorithm).toBe('ml-dsa-65');
      expect(keyPair.nistLevel).toBe(3);
      expect(keyPair.isTestKey).toBe(true);
      expect(keyPair.publicKey).toHaveLength(1952 * 2); // hex 인코딩 = 바이트 * 2
      expect(keyPair.privateKey).toHaveLength(4032 * 2);
    });

    test('ml-dsa-44 키 생성', async () => {
      const keyPair = await qs.keys.generate({ algorithm: 'ml-dsa-44' });
      expect(keyPair.algorithm).toBe('ml-dsa-44');
      expect(keyPair.nistLevel).toBe(2);
      expect(keyPair.publicKey).toHaveLength(1312 * 2);
    });

    test('ml-dsa-87 키 생성', async () => {
      const keyPair = await qs.keys.generate({ algorithm: 'ml-dsa-87' });
      expect(keyPair.algorithm).toBe('ml-dsa-87');
      expect(keyPair.nistLevel).toBe(5);
    });

    test('slh-dsa-128s 키 생성 시 경고 출력', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const keyPair = await qs.keys.generate({ algorithm: 'slh-dsa-128s' });
      expect(keyPair.algorithm).toBe('slh-dsa-128s');
      expect(keyPair.nistLevel).toBe(1);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('SLH-DSA does not support Managed (KMS) mode upgrade')
      );
      warnSpy.mockRestore();
    });

    test('지원하지 않는 알고리즘 에러', async () => {
      await expect(
        qs.keys.generate({ algorithm: 'invalid' as never })
      ).rejects.toThrow('지원하지 않는 알고리즘');
    });

    test('매 생성마다 다른 키 반환 (CSPRNG 확인)', async () => {
      const k1 = await qs.keys.generate();
      const k2 = await qs.keys.generate();
      expect(k1.publicKey).not.toBe(k2.publicKey);
      expect(k1.privateKey).not.toBe(k2.privateKey);
    });
  });

  // ── 프라이빗 키 유출 방지 테스트 ──

  describe('프라이빗 키 보안', () => {
    const qs = new QuantumSafe({
      apiKey: 'qs_sec_test_123',
      baseUrl: 'http://localhost:8000',
    });

    test('body에 privateKey 포함 시 에러', async () => {
      await expect(
        qs._request('POST', '/test', { privateKey: 'secret123' })
      ).rejects.toThrow('SECURITY');
    });

    test('body에 private_key 포함 시 에러', async () => {
      await expect(
        qs._request('POST', '/test', { private_key: 'secret123' })
      ).rejects.toThrow('SECURITY');
    });
  });

  // ── 모듈 존재 확인 ──

  test('모든 모듈이 초기화됨', () => {
    const qs = new QuantumSafe({ apiKey: 'qs_sec_test_123' });
    expect(qs.keys).toBeDefined();
    expect(qs.sign).toBeDefined();
    expect(qs.scan).toBeDefined();
    expect(typeof qs.verify).toBe('function');
  });
});
