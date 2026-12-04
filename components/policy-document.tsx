import policyDocuments from '@/content/policy-documents.json';
import { Fragment, ReactNode } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  for (const match of Array.from(text.matchAll(pattern))) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const token = match[0];
    if (token.startsWith('**')) parts.push(<strong key={index} className="font-semibold text-bone">{token.slice(2, -2)}</strong>);
    else if (token.startsWith('*')) parts.push(<em key={index}>{token.slice(1, -1)}</em>);
    else if (token.startsWith('`')) parts.push(<code key={index}>{token.slice(1, -1)}</code>);
    else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) parts.push(<a key={index} className="underline underline-offset-2 text-ember" href={link[2]}>{link[1]}</a>);
    }
    last = index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function renderMarkdown(markdown: string) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const Tag = (`h${Math.min(level + 1, 5)}`) as keyof JSX.IntrinsicElements;
      blocks.push(<Tag key={i} className="mb-3 mt-8 font-display text-xl uppercase tracking-wide text-bone first:mt-0">{inline(heading[2])}</Tag>);
      i++; continue;
    }
    if (line.startsWith('|') && i + 1 < lines.length && /^\|?\s*:?-+/.test(lines[i + 1].trim())) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const row = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
        if (!row.every((cell) => /^:?-+:?$/.test(cell))) rows.push(row);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(<div key={`table-${i}`} className="my-5 overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr>{head?.map((cell,j)=><th key={j} className="border border-bone/20 bg-bone/5 px-3 py-2">{inline(cell)}</th>)}</tr></thead><tbody>{body.map((row,j)=><tr key={j}>{row.map((cell,k)=><td key={k} className="border border-bone/15 px-3 py-2 align-top">{inline(cell)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (/^[-*]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const ordered = /^\d+[.)]\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\d+[.)]\s+/.test(lines[i].trim()) : /^[-*]\s+/.test(lines[i].trim()))) {
        items.push(lines[i].trim().replace(ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/, '')); i++;
      }
      const List = ordered ? 'ol' : 'ul';
      blocks.push(<List key={`list-${i}`} className={`${ordered ? 'list-decimal' : 'list-disc'} my-4 space-y-2 pl-6 text-sm leading-7 text-bone/75`}>{items.map((item,j)=><li key={j}>{inline(item)}</li>)}</List>);
      continue;
    }
    if (line.startsWith('> ')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push(<blockquote key={`quote-${i}`} className="my-4 border-l-2 border-ember pl-4 text-sm leading-7 text-bone/75">{quote.map((q,j)=><p key={j}>{inline(q)}</p>)}</blockquote>);
      continue;
    }
    const paragraph = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s|^[-*]\s|^\d+[.)]\s|^\|/.test(lines[i].trim())) paragraph.push(lines[i++].trim());
    blocks.push(<p key={`p-${i}`} className="my-3 text-sm leading-7 text-bone/75">{inline(paragraph.join(' '))}</p>);
  }
  return blocks;
}

export function PolicyDocument({ file }: { file: string }) {
  const markdown = policyDocuments[file as keyof typeof policyDocuments];
  if (!markdown) throw new Error(`Missing policy document: ${file}`);
  const title = markdown.match(/^#\s+(.+)$/m)?.[1] ?? 'Policy';
  const effectiveDate = markdown.match(/\*\*Effective date:\*\*\s*([^\n·]+)/i)?.[1]?.trim() ?? 'December 4, 2026';
  const body = markdown.replace(/^#\s+.+\n?/, '').replace(/^\*\*Effective date:\*\*[^\n]*\n?/im, '').trim();
  return <div className="flex min-h-screen flex-col bg-soot font-sans text-bone"><Header/><main className="container mx-auto w-full max-w-5xl flex-1 px-4 py-12"><article className="border border-bone/15 bg-charcoal-dark p-6 md:p-10"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-ember">Comfort Giggles · Policy</p><h1 className="mt-3 font-display text-4xl uppercase tracking-wide text-bone md:text-5xl">{title}</h1><p className="mt-4 text-xs text-bone/60">Effective date: {effectiveDate}</p><div className="mt-8">{renderMarkdown(body)}</div></article></main><Footer/></div>;
}
