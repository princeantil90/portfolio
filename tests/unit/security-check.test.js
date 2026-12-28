import { describe, expect, it } from 'vitest';
import { githubRepo, hasFix, matchAdvisories, parseRange, productionPackages } from '../../scripts/security-check.mjs';

const advisory = (range, extra = {}) => ({
  ghsa_id: 'GHSA-test',
  severity: 'high',
  summary: 'Example',
  vulnerabilities: [{ package: { ecosystem: 'npm', name: 'nodemailer' }, vulnerable_version_range: range, patched_versions: '11.4.1' }],
  ...extra,
});

describe('security check', () => {
  it('finds the GitHub repository in the forms npm packages use', () => {
    expect(githubRepo({ url: 'git+https://github.com/nodemailer/nodemailer.git' })).toBe('nodemailer/nodemailer');
    expect(githubRepo('git@github.com:owner/name.git')).toBe('owner/name');
    expect(githubRepo('expressjs/express')).toBe('expressjs/express');
    expect(githubRepo('https://gitlab.com/owner/name')).toBeNull();
    expect(githubRepo(undefined)).toBeNull();
  });

  it('flags the affected version and not the fixed one', () => {
    const list = [advisory('>= 11.0.0, <= 11.4.0')];
    expect(matchAdvisories({ name: 'nodemailer', version: '11.1.0' }, list).affected).toHaveLength(1);
    expect(matchAdvisories({ name: 'nodemailer', version: '11.4.1' }, list).affected).toEqual([]);
  });

  it('trusts the fixed version over a range with no upper end, within the same major version', () => {
    expect(hasFix('8.4.2', '8.4.0')).toBe(true);
    expect(hasFix('2.4.0', '1.20.6; 2.3.0')).toBe(true);
    expect(hasFix('2.2.0', '1.20.6; 2.3.0')).toBe(false);
    expect(hasFix('11.1.0', '10.6.11')).toBe(false);
    expect(hasFix('11.1.0', '')).toBe(false);
    expect(matchAdvisories({ name: 'nodemailer', version: '11.4.1' }, [advisory('>= 11.0.0')]).affected).toEqual([]);
  });

  it('ignores other packages and withdrawn advisories', () => {
    expect(matchAdvisories({ name: 'express', version: '5.0.0' }, [advisory('<= 11.4.0')]).affected).toEqual([]);
    const withdrawn = [advisory('<= 11.4.0', { withdrawn_at: '2026-12-27T00:00:00Z' })];
    expect(matchAdvisories({ name: 'nodemailer', version: '11.1.0' }, withdrawn).affected).toEqual([]);
  });

  it('reports a range it cannot read instead of treating it as safe', () => {
    expect(parseRange('all versions')).toBeNull();
    expect(matchAdvisories({ name: 'nodemailer', version: '11.1.0' }, [advisory('all versions')]).unreadable).toHaveLength(1);
  });

  it('checks what runs in production, including nested copies, and skips development tools', () => {
    const lock = {
      packages: {
        '': { version: '1.0.0' },
        'node_modules/a': { version: '1.0.0' },
        'node_modules/b/node_modules/a': { version: '2.0.0' },
        'node_modules/tool': { version: '3.0.0', dev: true },
      },
    };
    expect(productionPackages(lock).map(p => `${p.name}@${p.version}`)).toEqual(['a@1.0.0', 'a@2.0.0']);
  });
});
