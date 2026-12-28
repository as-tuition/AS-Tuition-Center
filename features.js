document.addEventListener('DOMContentLoaded', () => {
  const el = id => document.getElementById(id);
  const tr = (en, ta) => document.documentElement.lang === 'ta' ? ta : en;
  const element = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const selected = id => el(id).selectedOptions[0].textContent;
  function draft() {
    const parent = el('parent').value.trim();
    const subjects = el('wanted').value.trim();
    el('preview').textContent = [
      tr('Hello, I would like to enquire about admission.', 'வணக்கம், சேர்க்கை பற்றி அறிய விரும்புகிறேன்.'),
      parent && tr('Parent: ', 'பெற்றோர்: ') + parent,
      tr('Class: ', 'வகுப்பு: ') + selected('grade') + ' · ' + selected('board'),
      subjects && tr('Subjects: ', 'பாடங்கள்: ') + subjects,
      el('teacher').selectedIndex && tr('Teacher: ', 'ஆசிரியர்: ') + selected('teacher'),
      el('notes').value.trim()
    ].filter(Boolean).join('\n');
  }
  el('draft').addEventListener('input', draft);
  el('send').onclick = () => {
    draft();
    window.open('https://wa.me/919524863508?text=' + encodeURIComponent(el('preview').textContent),
      '_blank', 'noopener,noreferrer');
  };
  el('clear').onclick = () => {
    el('draft').querySelectorAll('input,textarea').forEach(field => field.value = '');
    el('draft').querySelectorAll('select').forEach(field => field.selectedIndex = 0);
    draft();
  };
  document.querySelectorAll('.ask').forEach(link => {
    link.onclick = () => {
      el('teacher').selectedIndex = link.dataset.teacher === 'Aravindh' ? 1 : 2;
      draft();
    };
  });

  let subject = 0, lesson, position, score, choice, timer, deadline, expired;
  const quiz = el('quiz');
  function showLesson() {
    const group = lessons.filter(item => item.level === el('level').value);
    lesson = group[subject];
    el('subjects').replaceChildren(...group.map((item, i) => {
      const card = element('button', tr(...item.subject));
      card.append(element('small', tr(...item.topic)));
      card.setAttribute('aria-pressed', i === subject);
      card.onclick = () => {
        if (i === subject) return;
        subject = i;
        reset();
        el('subjects').children[i].focus();
      };
      return card;
    }));
    el('sheet').href = lesson.file;
    el('topic').textContent = tr(...lesson.topic);
    render();
  }
  function reset() {
    clearInterval(timer);
    position = -1;
    expired = false;
    el('clock').textContent = '';
    el('timed').disabled = false;
    showLesson();
  }
  function render(focus = false) {
    quiz.replaceChildren();
    el('start').textContent = position < 0 ? tr('Start quiz','தொடங்குக') : tr('Restart','மீண்டும் தொடங்குக');
    if (position < 0) return;
    const total = lesson.questions.length;
    if (position === total || expired) {
      clearInterval(timer);
      el('timed').disabled = false;
      el('clock').textContent = '';
      quiz.append(element('h3', (expired ? tr('Time up · ','நேரம் முடிந்தது · ') : '') +
        tr('Score: ','மதிப்பெண்: ') + score + ' / ' + total));
    } else {
      const item = lesson.questions[position];
      quiz.append(element('h3', (position + 1) + '/' + total + ' · ' + tr(...item.q)));
      item.options.forEach((option, i) => {
        const button = element('button', tr(...option));
        button.disabled = choice !== null;
        if (button.disabled && item.answer === i) button.textContent = '✓ ' + button.textContent;
        if (choice === i && i !== item.answer) button.textContent = '✗ ' + button.textContent;
        button.onclick = () => {
          if (tick() || choice !== null) return;
          choice = i;
          if (choice === item.answer) score++;
          render(true);
        };
        quiz.append(button);
      });
      if (choice !== null) {
        const result = choice === item.answer ? tr('Correct! ','சரி! ') : tr('Correct answer: ','சரியான விடை: ');
        quiz.append(element('p', result + tr(...item.options[item.answer]) + ' · ' + tr(...item.why)));
        const next = element('button', position + 1 === total ? tr('See score','மதிப்பெண் காண்க') : tr('Next','அடுத்து'));
        next.className = 'btn';
        next.onclick = () => {
          position++;
          choice = null;
          render(true);
        };
        quiz.append(next);
      }
    }
    if (focus) quiz.focus();
  }
  function tick() {
    if (!deadline) return false;
    const remaining = Math.ceil((deadline - Date.now()) / 1000);
    if (remaining <= 0) {
      expired = true;
      render(quiz.contains(document.activeElement));
      return true;
    }
    el('clock').textContent = remaining + tr(' s',' வி');
    return false;
  }
  el('level').onchange = reset;
  el('start').onclick = () => {
    reset();
    score = position = 0;
    choice = null;
    el('timed').disabled = true;
    deadline = el('timed').checked ? Date.now() + 90000 : 0;
    if (deadline) {
      tick();
      timer = setInterval(tick, 500);
    }
    render(true);
  };

  const url = el('site-url').href;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      el('share-info').textContent = tr('Link copied.','இணைப்பு நகலெடுக்கப்பட்டது.');
    } catch {
      el('share-info').textContent = tr('Copy the link shown above.','மேலுள்ள இணைப்பை நகலெடுக்கவும்.');
    }
  }
  el('copy-link').onclick = copyLink;
  el('share-link').onclick = async () => {
    if (!navigator.share) return copyLink();
    try { await navigator.share({title:'A.S Tuition Center', url}); }
    catch (error) { if (error.name !== 'AbortError') await copyLink(); }
  };
  el('zoom').onclick = () => el('zoom').setAttribute('aria-pressed', document.body.classList.toggle('large'));
  const speech = window.speechSynthesis;
  const stop = () => speech?.cancel();
  el('silence').onclick = stop;
  window.addEventListener('pagehide', stop);
  el('speak').onclick = () => {
    stop();
    const info = el('voice-info');
    const voice = speech?.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(tr('en','ta')));
    if (!voice) {
      info.textContent = tr('No local English voice available. Check your device speech settings.',
        'தமிழ் குரல் கிடைக்கவில்லை. சாதனத்தின் குரல் அமைப்பைச் சரிபார்க்கவும்.');
      return;
    }
    const part = el(['about','courses','faq','quiz'][el('read-part').selectedIndex]);
    const words = part.textContent.trim();
    if (!words) {
      info.textContent = tr('Start a quiz first.','முதலில் பயிற்சியைத் தொடங்குங்கள்.');
      return;
    }
    info.textContent = '';
    const utterance = new SpeechSynthesisUtterance(Array.from(part.children, node => node.textContent.trim()).join('. '));
    utterance.voice = voice;
    utterance.lang = voice.lang;
    speech.speak(utterance);
  };
  el('lang-toggle').addEventListener('click', () => {
    stop();
    el('voice-info').textContent = el('share-info').textContent = '';
    draft();
    showLesson();
  });
  draft();
  reset();
});

// Only read the three explicit resource links. No account tokens or folder discovery.
document.addEventListener('DOMContentLoaded', () => {
  const panels = document.querySelectorAll('#resources details');
  function update(panel) {
    const list = panel.querySelector('.drive-list');
    if (!panel.open || !navigator.onLine) {
      list.replaceChildren();
      return;
    }
    if (list.firstChild) return;
    const link = panel.querySelector('a');
    const id = link.pathname.split('/').pop();
    const frame = document.createElement('iframe');
    const heading = panel.querySelector('summary');
    frame.title = heading.dataset.en + ' / ' + heading.dataset.ta;
    frame.referrerPolicy = 'no-referrer';
    frame.src = 'https://drive.google.com/embeddedfolderview?id=' + encodeURIComponent(id) + '#list';
    list.append(frame);
  }
  function connection() {
    document.getElementById('drive-offline').hidden = navigator.onLine;
    panels.forEach(update);
  }
  panels.forEach(panel => panel.addEventListener('toggle', () => update(panel)));
  window.addEventListener('online', connection);
  window.addEventListener('offline', connection);
  window.addEventListener('pageshow', connection);
  connection();
});
