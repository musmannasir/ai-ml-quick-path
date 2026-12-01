// Checks every animation without building the site: each ```anim block parses, follows a diagram (or its visual), names known actors,
// and each scene draws the same scenarios and step counts as its block; scene text stays inside its picture's width (a rough estimate).
// Prints how many animations of each kind exist. Usage: node scripts/check-anims.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAnim, SCENES, ANIM_TYPES } from '../src/lib/anim.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS = join(ROOT, 'src', 'content', 'lessons');
const problems = [];
const count = { story: 0, scene: 0, auto: 0, lessonsWithStory: new Set() };
const usedScenes = new Set();

for (const part of readdirSync(LESSONS)) {
  for (const f of readdirSync(join(LESSONS, part)).filter((x) => x.endsWith('.md'))) {
    const where = `${part}/${f}`;
    const lines = readFileSync(join(LESSONS, part, f), 'utf8').replace(/\r\n/g, '\n').split('\n');
    let last = null; // 'diagram:<type>', 'visual', or other
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^```(\w+)?\s*(.*)$/);
      if (!m) { if (lines[i].trim() && last && !last.startsWith('diagram') && last !== 'visual') last = null; else if (lines[i].trim()) last = null; continue; }
      const lang = m[1] || '', title = m[2].trim(), body = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i]);
      if (lang === 'diagram') { last = 'diagram:' + title.split(/\s+/)[0]; if (ANIM_TYPES.has(title.split(/\s+/)[0])) count.auto++; continue; }
      if (lang === 'visual') { if (!last || !last.startsWith('diagram')) problems.push(`${where}: visual "${title}" does not follow a diagram`); last = last ? last + '+visual' : null; continue; }
      if (lang === 'anim') {
        if (!last || !last.startsWith('diagram')) problems.push(`${where}: anim "${title}" must come straight after a diagram or its visual`);
        if (last && ANIM_TYPES.has(last.slice(8).replace('+visual', ''))) count.auto--;
        try {
          const a = parseAnim(title, body, where);
          count.lessonsWithStory.add(f);
          if (a.scene) {
            count.scene++; usedScenes.add(a.scene);
            const sc = SCENES[a.scene];
            if (!sc) { problems.push(`${where}: unknown scene "${a.scene}"`); continue; }
            const datas = sc.scenarios();
            if (datas.length !== a.scenarios.length) problems.push(`${where}: scene "${a.scene}" draws ${datas.length} scenarios, the block has ${a.scenarios.length}`);
            a.scenarios.forEach((s, k) => { if (datas[k] && datas[k].steps !== s.steps.length) problems.push(`${where}: scenario "${s.name}" has ${s.steps.length} steps, the scene draws ${datas[k].steps}`); });
            for (const d of datas) for (const e of d.els) for (let k = 0; k <= d.steps; k++) {
              const st = e.st(k);
              if (st.x != null && (st.x < -1 || st.x > sc.width)) problems.push(`${where}: scene "${a.scene}" puts an element at x=${st.x}, outside the picture`);
              if (st.y != null && (st.y < -1 || st.y > sc.height)) problems.push(`${where}: scene "${a.scene}" puts an element at y=${st.y}, outside the picture`);
            }
          } else count.story++;
        } catch (e) { problems.push(e.message); }
        last = null; continue;
      }
      last = null;
    }
  }
}
for (const name of Object.keys(SCENES)) if (!usedScenes.has(name)) problems.push(`scene "${name}" is registered but no lesson uses it`);
const uniq = [...new Set(problems)];
console.log(`${count.scene} scene animations, ${count.story} sequence animations, ${count.auto} auto animations; ${count.lessonsWithStory.size} lessons have a hand-made animation.`);
if (uniq.length) { console.log(uniq.join('\n')); process.exit(1); }
console.log('Animation checks passed.');
