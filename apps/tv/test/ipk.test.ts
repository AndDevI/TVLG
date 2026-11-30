import { describe, expect, it } from 'vitest';
import { buildIpk, createTar, parseTar, readIpk } from '../../../scripts/lib/ipk.mjs';

const MTIME = 1796067000; // 2026-11

describe('empacotador .ipk', () => {
  it('ida e volta: ar → control/data tar.gz com layout do webOS', () => {
    const ipk = buildIpk({
      appId: 'org.example.app',
      version: '1.2.3',
      mtime: MTIME,
      maintainer: 'Teste',
      description: 'App de teste',
      files: [
        { rel: 'index.html', data: Buffer.from('<!doctype html>') },
        { rel: 'appinfo.json', data: Buffer.from('{"id":"org.example.app"}') },
        { rel: 'assets/a.js', data: Buffer.from('var a=1;') },
      ],
    });
    const r = readIpk(ipk);
    expect(r.order).toEqual(['debian-binary', 'control.tar.gz', 'data.tar.gz']);
    expect(r.debianBinary).toBe('2.0\n');
    const control = r.control[0].data.toString();
    expect(control).toContain('Package: org.example.app\n');
    expect(control).toContain('Version: 1.2.3\n');
    expect(control).toContain('Architecture: all\n');
    expect(r.data.map((e) => e.path)).toEqual([
      'usr/palm/applications/org.example.app/appinfo.json',
      'usr/palm/applications/org.example.app/assets/a.js',
      'usr/palm/applications/org.example.app/index.html',
    ]);
    for (const e of r.data) {
      expect(e.checksumOk).toBe(true);
      expect(e.mtime).toBe(MTIME);
      expect(e.mode).toBe(0o644);
      expect(e.uname).toBe('root');
    }
    expect(r.data[1].data.toString()).toBe('var a=1;');
  });

  it('é determinístico (mesma entrada → mesmos bytes)', () => {
    const opt = { appId: 'org.example.app', version: '0.0.1', mtime: MTIME, maintainer: 'T', description: 'D', files: [{ rel: 'x', data: Buffer.from('1') }] };
    expect(buildIpk(opt).equals(buildIpk(opt))).toBe(true);
  });

  it('recusa mtime zero (webOS 5.x rejeita datas de 1970)', () => {
    expect(() => createTar([{ path: 'a', data: Buffer.from('x'), mtime: 0 }])).toThrow(/mtime/);
  });

  it('usa o campo prefix do ustar para caminhos longos', () => {
    const long = 'usr/palm/applications/org.example.app/' + 'd/'.repeat(40) + 'file.js';
    const [e] = parseTar(createTar([{ path: long, data: Buffer.from('ok'), mtime: MTIME }]));
    expect(e.path).toBe(long);
    expect(e.checksumOk).toBe(true);
  });
});
