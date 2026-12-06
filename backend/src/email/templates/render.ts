import type {TemplateData,TemplateDefinition} from './registry'

export interface RenderedTemplate {
  subject:string
  preview:string
  text:string
  html:string
}

function escape(value:string) {
  return value.replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character] ?? character))
}

export function renderTemplate(template:TemplateDefinition,data:TemplateData):RenderedTemplate {
  const subject=template.subject(data), preview=template.preview(data), heading=template.heading(data), body=template.body(data)
  const reference=escape(data.reference), division=escape(data.division), link=escape(data.link), safePreview=escape(preview), safeHeading=escape(heading)
  const paragraphs=body.split('\n').map(line=>`<p style="margin:0 0 16px;color:#243040;font:16px/1.55 Arial,sans-serif">${escape(line)}</p>`).join('')
  const text=[preview,heading,`Reference: ${data.reference}`,`Division: ${data.division}`,'',body,'',`${template.buttonLabel}: ${data.link}`].join('\n')
  const html=`<!doctype html><html lang="en"><body style="margin:0;background:#f4f6f8"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${safePreview}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border:1px solid #e1e6eb;border-radius:12px;overflow:hidden"><tr><td style="padding:24px 28px;background:#121820;color:#fff;font:700 20px Arial,sans-serif">Ibrahim Lootah Group<br><span style="font:400 13px Arial,sans-serif;color:#c8d2dc">Credit Facility Portal</span></td></tr><tr><td style="padding:28px"><h1 style="margin:0 0 20px;color:#121820;font:700 26px/1.2 Arial,sans-serif">${safeHeading}</h1><p style="margin:0 0 8px;color:#596675;font:14px Arial,sans-serif"><strong>Reference:</strong> ${reference}</p><p style="margin:0 0 24px;color:#596675;font:14px Arial,sans-serif"><strong>Division:</strong> ${division}</p>${paragraphs}<p style="margin:24px 0"><a href="${link}" style="display:inline-block;background:#121820;color:#fff;text-decoration:none;border-radius:7px;padding:13px 18px;font:700 15px Arial,sans-serif">${escape(template.buttonLabel)}</a></p><p style="margin:24px 0 0;color:#71808e;font:12px/1.5 Arial,sans-serif">Sign in to the portal to view the application. Please do not reply to this automated message.</p></td></tr><tr><td style="padding:18px 28px;background:#f7f8fa;color:#71808e;font:12px Arial,sans-serif">Ibrahim Lootah Group of Companies · Credit Facility Portal</td></tr></table></td></tr></table></body></html>`
  return {subject,preview,text,html}
}
