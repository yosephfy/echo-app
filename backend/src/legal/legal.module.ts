import { Controller, Get, Header, Module, NotFoundException, Param } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt = require('markdown-it');

const md = new MarkdownIt({ html: false, linkify: true });
const TITLES: Record<string, string> = { terms: 'Terms', privacy: 'Privacy Policy' };

function page(slug: string): string {
  const source = readFileSync(join(__dirname, 'content', `${slug}.md`), 'utf8');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Echo ${TITLES[slug]}</title><style>:root{color-scheme:light dark}body{font:17px/1.6 Georgia,serif;max-width:42rem;margin:0 auto;padding:2rem 1.25rem 4rem}h1,h2{font-family:system-ui,sans-serif;line-height:1.2}h1{font-size:2rem}h2{font-size:1.25rem;margin-top:2rem}a{color:#0e7c7b}</style></head><body>${md.render(source)}</body></html>`;
}

@Controller('legal')
export class LegalController {
  @Get(':slug')
  @Header('Content-Type', 'text/html; charset=utf-8')
  get(@Param('slug') slug: string) {
    if (!Object.hasOwn(TITLES, slug)) throw new NotFoundException();
    return page(slug);
  }
}

@Module({ controllers: [LegalController] })
export class LegalModule {}
