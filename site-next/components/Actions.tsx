'use client';
import { useEffect, useState } from 'react';
import { zip } from '@/lib/zip';

const RAW = 'https://raw.githubusercontent.com/dhyan2815/Agent-Sandbox/main/';
const get = async (p: string) => {
  const res = await fetch(RAW + p.split('/').map(encodeURIComponent).join('/'));
  if (!res.ok) throw new Error(p);
  return new Uint8Array(await res.arrayBuffer());
};
const save = (blob: Blob, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

type Props = { dir: string; file: string; files: string[]; name: string; text?: string; editUrl: string };

export default function Actions({ dir, file, files, name, text, editUrl }: Props) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!note || note === 'Downloading') return;
    const t = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(t);
  }, [note]);
  const copy = () => navigator.clipboard.writeText(text!).then(() => setNote('Copied ' + file), () => setNote('The browser blocked copying'));

  async function download() {
    setNote('Downloading');
    try {
      if (files.length === 1) save(new Blob([await get(dir + file)]), file);
      else {
        const todo = [...files];
        const got: [string, Uint8Array][] = [];
        await Promise.all(Array.from({ length: 8 }, async () => {
          for (let f; (f = todo.shift()); ) try { got.push([`${name}/${f}`, await get(dir + f)]); } catch {}
        }));
        if (!got.length) throw new Error('nothing');
        save(zip(got.sort((a, b) => (a[0] < b[0] ? -1 : 1))), name + '.zip');
        if (got.length < files.length) return setNote(`Saved ${got.length} of ${files.length} files. The rest aren't on GitHub.`);
      }
      setNote('Saved');
    } catch {
      setNote("Couldn't download from GitHub. Try again.");
    }
  }

  return (
    <div className="act">
      {text != null && <button onClick={copy}>Copy file</button>}
      <button onClick={download}>{files.length > 1 ? `Download all ${files.length} files` : 'Download'}</button>
      <a href={editUrl} target="_blank" rel="noreferrer">Edit on GitHub</a>
      <span role="status">{note && <span className="toast">{note}</span>}</span>
    </div>
  );
}
