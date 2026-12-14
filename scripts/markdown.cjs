module.exports = function markdown(source,escapeHtml){
    var SHORTCUT = /([⌘⌥⇧⌃]+(?:Return|Esc|Space|[A-Za-z0-9\\\/;,.<>+\-−=]))/g;
    // ---- Markdown (Agents & MCP pages) ----
    function slugify(text) {
        return 'md-' + String(text).toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    function inlineMarkdown(text) {
        var codes = [];
        var out = escapeHtml(text).replace(/`([^`]+)`/g, function (m, code) {
            codes.push('<code>' + code + '</code>');
            return '\u0000' + (codes.length - 1) + '\u0000';
        });
        out = out
            .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, href) {
                if (/^[a-z-]+\.md$/.test(href)) href = '/guides/mica/mcp-' + href.slice(0,-3) + '/';
                var safe = /^(https?:|mailto:|#|\.{0,2}\/)/.test(href) ? href : '#';
                var external = /^https?:/.test(safe) && safe.indexOf('rezonating.app') < 0;
                return '<a href="' + safe + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>';
            })
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
            .replace(/(^|[\s(])_([^_\s][^_]*)_(?=[\s).,;:]|$)/g, '$1<em>$2</em>')
            .replace(SHORTCUT, '<kbd>$1</kbd>');
        return out.replace(/\u0000(\d+)\u0000/g, function (m, i) { return codes[Number(i)]; });
    }

    function renderMarkdown(source) {
        var lines = source.replace(/\r\n/g, '\n').split('\n');
        var html = '';
        var toc = [];
        var i = 0;
        var seenTitle = false;
        function isBlockStart(l) {
            return /^(#{1,4}\s|```|>\s?|\|)/.test(l) || /^\s*([-*]|\d+\.)\s+/.test(l);
        }
        while (i < lines.length) {
            var line = lines[i];
            if (!line.trim()) { i++; continue; }
            var fence = line.match(/^```\s*([\w+-]*)/);
            if (fence) {
                var code = [];
                i++;
                while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
                i++;
                html += '<div class="md-code"><div class="md-code-bar"><span>' + escapeHtml(fence[1] || 'text') + '</span>' +
                    '<button type="button" class="md-copy" data-copy-code>Copy</button></div><pre><code>' + escapeHtml(code.join('\n')) + '</code></pre></div>';
                continue;
            }
            var heading = line.match(/^(#{1,4})\s+(.*)$/);
            if (heading) {
                var level = heading[1].length;
                if (level === 1 && !seenTitle) { seenTitle = true; i++; continue; }
                var text = inlineMarkdown(heading[2]);
                var id = slugify(heading[2]);
                var tag = 'h' + Math.min(level + (level === 1 ? 1 : 0), 4);
                if (tag === 'h2') toc.push([id, heading[2].replace(/`/g, '')]);
                html += '<' + tag + ' class="md-' + tag + '" id="' + id + '">' + text + '</' + tag + '>';
                i++;
                continue;
            }
            if (/^\|/.test(line)) {
                var rows = [];
                while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
                var cells = function (r) { return r.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, '|'); }); };
                var head = cells(rows[0]);
                var body = rows.slice(/^\|[\s:|-]+\|?\s*$/.test(rows[1] || '') ? 2 : 1);
                html += '<div class="md-table"><table><thead><tr>' + head.map(function (c) { return '<th>' + inlineMarkdown(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
                    body.map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td>' + inlineMarkdown(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
                    '</tbody></table></div>';
                continue;
            }
            if (/^>\s?/.test(line)) {
                var quote = [];
                while (i < lines.length && /^>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^>\s?/, '')); i++; }
                html += '<blockquote class="md-note"><p>' + inlineMarkdown(quote.join(' ')) + '</p></blockquote>';
                continue;
            }
            var listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+/);
            if (listMatch) {
                var ordered = /\d/.test(listMatch[2]);
                var items = [];
                while (i < lines.length) {
                    var l = lines[i];
                    var m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
                    if (m) {
                        items.push({ depth: m[1].length >= 2 ? 1 : 0, text: m[3] });
                        i++;
                    } else if (l.trim() && /^\s{2,}/.test(l) && items.length) {
                        items[items.length - 1].text += ' ' + l.trim();
                        i++;
                    } else {
                        break;
                    }
                }
                var tagName = ordered ? 'ol' : 'ul';
                html += '<' + tagName + ' class="md-list">' + items.map(function (it) {
                    return '<li' + (it.depth ? ' class="md-sub"' : '') + '>' + inlineMarkdown(it.text) + '</li>';
                }).join('') + '</' + tagName + '>';
                continue;
            }
            var para = [line.trim()];
            i++;
            while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { para.push(lines[i].trim()); i++; }
            html += '<p>' + inlineMarkdown(para.join(' ')) + '</p>';
        }
        return { html: html, toc: toc };
    }

    return renderMarkdown(source)
}
