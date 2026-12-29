// Vercel Node function. Common questions work without a model or an API key.
const facts = [
  [/\be-?mail\b|contact|\bhire\b|\bcall\b|phone|mobile number|reach (him|ralph|you)|collaborat|available|open to|availability|whatsapp/i, "Use the form in Let’s talk to reach Ralph, or connect with him on LinkedIn."],
  [/resume|résumé|\bcv\b/i, "Use Download resume at the top of this page for Ralph’s PDF résumé."],
  [/goals?|ambition|aspir|looking for|type of role|what (job|role)|future plan|next step/i, "Ralph wants to grow as a full-stack developer building practical tools for real users. He’s open to web development roles and collaborations. Filepop and De Chavez Waterhaus show the kind of work he enjoys."],
  [/linkedin/i, "Find Ralph on LinkedIn at linkedin.com/in/escote-ralph-aian-b-156b76327. There’s also a direct link in the contact section."],
  [/\bphp\b.*(built|made|projects?)|(projects?|built|made|build).*\bphp\b/i, "Ralph used PHP and MySQL for De Chavez Waterhaus, Little Steps and the visitor log at Casa Hacienda de Tejeros. The case studies cover his role on each team."],
  [/file\s*pop|ffmpeg|pdf|mp3|video|file tool|react|typescript/i, "Filepop is Ralph’s set of 16 in-browser tools for audio, video, images and PDFs. He used React, TypeScript and FFmpeg.wasm in a Web Worker. You can try it from Featured Projects."],
  [/water|chavez|gcash|deliver/i, "Ralph built De Chavez Waterhaus as a full-stack capstone for a real client. It handles orders, scheduled refills, GCash payments, inventory and dispatch using PHP and MySQL."],
  [/little\s*steps|child|growth/i, "Ralph led the Little Steps team and worked across the stack. He designed the database and wrote PHP logic to store and update child growth records."],
  [/visitor|casa|\bintern(ship)?\b|logbook/i, "Ralph was an IT intern at Casa Hacienda de Tejeros from February to May 2025. He worked on PHP and MySQL validation and record handling for a walk-in visitor log."],
  [/github|source code/i, "Ralph’s GitHub profile is github.com/301Ralph. The Waterhaus project includes a source code link. Some projects have walkthroughs instead of public source."],
  [/case stud|demos?|walkthrough/i, "Choose Case study below any project to see Ralph’s technical decisions. Filepop, Waterhaus and Visitor’s Log have video previews. Little Steps has an interactive example."],
  [/school|university|education|degree|graduate|stud(y|ied)|college/i, "Ralph earned a BS in Information Technology at Cavite State University, CCAT Campus, in 2025. He also studied Computer Systems Servicing at Cavite National High School."],
  [/experience|job|career|robot|astro|history|worked|employment/i, "Ralph worked at Astro Robotics as a Robot Operator from August 2025 to April 2026, preparing and validating datasets. Before that he worked on a visitor log as an IT intern at Casa Hacienda de Tejeros."],
  [/skills?|tech|languages?|stack|tools?|php|javascript|mysql|laravel|python|backend|front.?end|framework/i, "Ralph builds interfaces with HTML, CSS, JavaScript, React and TypeScript. His backend experience includes PHP, Laravel and MySQL. He also works with Python, Java, Git and browser media tools."],
  [/projects?|apps?|portfolio|examples?|what.*(built|made)|show.*work/i, "Start with Filepop, a browser-based file toolkit. Ralph also built De Chavez Waterhaus, worked on Visitor’s Log and led Little Steps. Ask about any of them for more detail."],
  [/cavite|location|where.*(live|based|from|locat)/i, "Ralph is based in Cavite, Philippines."],
  [/^(hi|hey|hello|about|who|tell me about|introduce|what does ralph|ralph)\b|your name|what do you do|background|yourself/i, "Ralph Aian Escote is a web developer based in Cavite, Philippines. He builds browser tools and full-stack web applications. Ask about his projects, skills or experience."]
];

module.exports = async function assistant(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') return res.status(405).json({error:'Use POST.'});
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > 460) return res.status(400).json({error:'Enter a question up to 460 characters.'});
  const match = facts.find(([pattern]) => pattern.test(message));
  if (match) return res.status(200).json({reply:match[1]});

  // Keep the existing provider optional for follow-ups that need more interpretation.
  if (process.env.GROQ_API_KEY) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method:'POST', signal:AbortSignal.timeout(5500),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.GROQ_API_KEY},
        body:JSON.stringify({
          model:process.env.GROQ_MODEL || 'llama-3.1-8b-instant', max_tokens:180, temperature:0.25,
          messages:[
            {role:'system',content:'Answer briefly about Ralph only, using these facts. If information is missing, say so and suggest asking Ralph. Never give out email addresses or phone numbers. Decline unrelated requests. Use plain text.\n'+facts.map(item=>item[1]).join('\n')},
            {role:'user',content:message}
          ]
        })
      });
      const answer = response.ok && (await response.json()).choices?.[0]?.message?.content;
      if (typeof answer==='string' && answer.trim() && !/@|(?:\d[\s().+-]*){10}/.test(answer)) return res.status(200).json({reply:answer.trim()});
    } catch { /* Fall through to a useful local answer. */ }
  }
  return res.status(200).json({reply:"I don't have that detail in Ralph’s portfolio. Try “What did Ralph build with PHP?” or use the contact form."});
};
