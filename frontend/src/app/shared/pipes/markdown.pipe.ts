import { Pipe, PipeTransform, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { marked } from 'marked';

// Configure marked for safe, inline-friendly rendering
marked.setOptions({
  breaks: true,
  gfm: true,
});

@Pipe({
  name: 'markdown',
  standalone: true,
})
export class MarkdownPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    const html = marked.parse(value, { async: false }) as string;
    // LLM output is untrusted: strip scripts, event handlers and javascript: URLs
    return this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
  }
}
