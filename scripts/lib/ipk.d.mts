export type TarEntry = { path: string; data: Buffer; mtime: number; mode?: number };
export type ParsedTarEntry = {
  path: string;
  size: number;
  mode: number;
  mtime: number;
  type: string;
  uname: string;
  checksumOk: boolean;
  data: Buffer;
};
export function createTar(entries: TarEntry[]): Buffer;
export function parseTar(buf: Buffer): ParsedTarEntry[];
export function createAr(members: Array<{ name: string; data: Buffer }>, mtime: number): Buffer;
export function parseAr(buf: Buffer): Array<{ name: string; mtime: number; data: Buffer }>;
export function buildIpk(opt: {
  appId: string;
  version: string;
  files: Array<{ rel: string; data: Buffer }>;
  mtime: number;
  maintainer: string;
  description: string;
}): Buffer;
export function readIpk(buf: Buffer): {
  order: string[];
  arMtimes: number[];
  debianBinary: string;
  control: ParsedTarEntry[];
  data: ParsedTarEntry[];
};
