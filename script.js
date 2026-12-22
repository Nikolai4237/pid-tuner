// --- Карточки P-этапа ---
const pCards = [
    { id: 'unstable', title: 'Расходится', verdict: 'СТОП! Ручной режим!', danger: true,
      image: 'assets/p_unstable.svg',
      whatYouSee: 'Каждая волна больше предыдущей',
      why: 'Контур неустойчив: Kp слишком велик, либо перепутано направление действия клапана',
      whatToDo: 'Немедленно в ручной режим. Затем проверить направление действия и вернуться с Kp в 2-3 раза меньше.' },
    { id: 'ringing', title: 'Звенит', verdict: 'Уменьшить Kp на 25-30%',
      image: 'assets/p_ringing.svg',
      whatYouSee: 'Несколько забросов почти одинаковой силы, долго не гаснет',
      why: 'Kp слишком велик: регулятор дёргает клапан на каждый чих, рывок отражается обратно как эхо',
      whatToDo: 'Уменьшить Kp на 25-30% и повторить ступеньку.' },
    { id: 'ideal', title: 'Идеально', verdict: 'P-этап готов',
      image: 'assets/p_ideal.svg',
      whatYouSee: 'Один небольшой заброс и успокоение',
      why: 'Золотая середина: затухание 1/4 — каждая волна вчетверо меньше предыдущей',
      whatToDo: 'Фиксируй пробу и переходи к I. Рекомендация: Ti = 4 × время до пика.' },
    { id: 'sluggish', title: 'Вялый', verdict: 'Увеличить Kp на 30-50%',
      image: 'assets/p_sluggish.svg',
      whatYouSee: 'Ползёт медленно и монотонно, ни разу не пересекая уставку',
      why: 'Kp мал: регулятор «стесняется», при отклонении приоткрывает клапан чуть-чуть',
      whatToDo: 'Увеличить Kp на 30-50%. Следи, чтобы не появился звон.' },
    { id: 'offset', title: 'Висит ниже', verdict: 'Нужна интегральная',
      image: 'assets/p_offset.svg',
      whatYouSee: 'Остановился, не доехав до уставки',
      why: 'Это природа П-регулятора: ошибка — «топливо» для клапана. Недоезд = статическая ошибка',
      whatToDo: 'P-этап завершён. Переходи к добавлению I.' },
    { id: 'marginal', title: 'Качается вечно', verdict: 'Уменьшить Kp вдвое',
      image: 'assets/p_marginal.svg',
      whatYouSee: 'Равные волны вокруг уставки, амплитуда не убывает',
      why: 'Kp дошёл до критического значения Ku — границы устойчивости',
      whatToDo: 'Уменьшить Kp примерно вдвое. Если ты дотянул до этого нарочно — запомни Ku.' }
];

// --- Карточки I-этапа ---
const iCards = [
    { id: 'ti-big', title: 'Ti слишком велик', verdict: 'Уменьшить Ti в 1.5-2 раза',
      image: 'assets/i_ti_big.svg',
      whatYouSee: 'Ползёт к уставке, но замирает чуть-чуть не доезжая',
      why: 'Интеграл копит ошибку слишком медленно: большой Ti — интеграл почти спит',
      whatToDo: 'Уменьшить Ti в 1.5-2 раза.' },
    { id: 'ti-small', title: 'Ti слишком мал', verdict: 'Увеличить Ti на 40-50%',
      image: 'assets/i_ti_small.svg',
      whatYouSee: 'Длинные медленные волны вокруг уставки, которых на P-этапе не было',
      why: 'Интеграл перелетает: накопил много за время большой ошибки и долго «выпускает» его',
      whatToDo: 'Увеличить Ti на 40-50%.' },
    { id: 'ti-good', title: 'Ti подобран', verdict: 'I-этап готов',
      image: 'assets/i_ti_good.svg',
      whatYouSee: 'Статическая ошибка ушла, заброс вырос умеренно (+3-5%)',
      why: 'Интеграл дожимает остаточную ошибку, не раскачивая процесс',
      whatToDo: 'Фиксируй пробу. D обычно не обязателен.' }
];

let currentStage = 'P';
let context = {};
let currentCard = null;

const UNITS = {
    '°C':   [0, 150], '°F':   [32, 300],
    'bar':  [0, 10],  'kPa':  [0, 1000],
    'psi':  [0, 145], '%':    [0, 100],
    'м³/ч': [0, 50]
};

document.getElementById('unit-select').addEventListener('change', (e) => {
    const [mn, mx] = UNITS[e.target.value] || [0, 100];
    document.getElementById('min-scale').value = mn;
    document.getElementById('max-scale').value = mx;
});

function startTuning() {
    const name = document.getElementById('process-name').value.trim();
    const unit = document.getElementById('unit-select').value;
    const min = parseFloat(document.getElementById('min-scale').value);
    const max = parseFloat(document.getElementById('max-scale').value);

    if (!name || isNaN(min) || isNaN(max) || max <= min) {
        alert('Заполни название и корректный диапазон шкалы!');
        return;
    }

    context = { name, unit, min, max, range: max - min };
    document.getElementById('current-process-title').innerText = name;
    document.getElementById('current-unit-badge').innerText = unit + ' ' + min + '–' + max;
    showScreen('screen-tuning');
    loadCards();
}

function loadCards() {
    const container = document.getElementById('cards-container');
    container.innerHTML = '';
    (currentStage === 'P' ? pCards : iCards).forEach(card => {
        const div = document.createElement('div');
        div.className = 'card' + (card.danger ? ' danger' : '');
        div.onclick = () => showAdvice(card);
        div.innerHTML =
            '<img src="' + card.image + '" alt="' + card.title + '">' +
            '<span class="card-title">' + card.title + '</span>' +
            '<span class="card-verdict">' + card.verdict + '</span>';
        container.appendChild(div);
    });
}

function showAdvice(card) {
    currentCard = card;
    document.getElementById('advice-content').innerHTML =
        '<p><strong>Контур:</strong> ' + context.name + ' (' + context.min + '–' + context.max + ' ' + context.unit + ')</p>' +
        '<p><strong>Ситуация:</strong> ' + card.title + '</p>' +
        '<hr>' +
        '<p>👁 <strong>Что видишь:</strong> ' + card.whatYouSee + '</p>' +
        '<p>💡 <strong>Что делать:</strong> <span style="font-size:17px;color:#2c3e50;">' + card.whatToDo + '</span></p>' +
        '<p style="font-size:14px;color:#555;">🧠 <strong>Почему так:</strong> ' + card.why + '</p>';
    showScreen('screen-advice');
}

// --- Числовой ввод: расчёт OS и DR по тренду ---
function numericInput() {
    const sp = prompt('Уставка после ступеньки (' + context.unit + '):');
    const pvMax = prompt('Первый пик после ступеньки (' + context.unit + '):');
    const pvValley = prompt('Первый провал после пика (' + context.unit + '):\n(если провала нет — введи то же число)');
    if (sp === null || pvMax === null || pvValley === null) return;

    const os = (parseFloat(pvMax) - parseFloat(sp)) / context.range * 100;
    const a1 = parseFloat(pvMax) - parseFloat(sp);
    const a2 = Math.max(0, parseFloat(sp) - parseFloat(pvValley));
    const dr = a1 > 0.0001 ? a2 / a1 : 0;

    let card;
    if (os >= 25 || dr > 0.7) card = pCards[1];        // звенит
    else if (dr > 0.9) card = pCards[5];               // качается вечно
    else if (os > 40 && dr > 0.5) card = pCards[0];    // опасная зона
    else if (os >= 3 && os <= 15 && dr >= 0.1 && dr <= 0.5) card = pCards[2]; // идеально
    else if (os < 3) card = pCards[3];                 // вялый
    else card = pCards[2];

    showAdvice(card);
    alert('Расчёт: OS = ' + os.toFixed(1) + '% шкалы (' + (os / 100 * context.range).toFixed(1) + ' ' + context.unit + '), DR = ' + dr.toFixed(2) + '\nПодобрана карточка: ' + card.title);
}

// --- Журнал (localStorage) ---
function saveTrialAndBack() {
    if (!currentCard) return;
    const log = JSON.parse(localStorage.getItem('pid_log') || '[]');
    log.unshift({
        time: new Date().toLocaleString(),
        loop: context.name, unit: context.unit,
        stage: currentStage, card: currentCard.title,
        advice: currentCard.verdict
    });
    localStorage.setItem('pid_log', JSON.stringify(log));
    alert('Проба сохранена в журнал!');
    goBackToCards();
}

function renderLog() {
    const list = document.getElementById('log-list');
    const log = JSON.parse(localStorage.getItem('pid_log') || '[]');
    list.innerHTML = log.length
        ? log.map(e => '<li><strong>[' + e.time + ']</strong> ' + e.loop + ' (' + e.unit + '), этап ' + e.stage + ': <b>' + e.card + '</b> → ' + e.advice + '</li>').join('')
        : '<li>Пока пусто. Настрой контур и зафиксируй пробу.</li>';
}

// --- Навигация ---
function switchStage(stage, btn) {
    currentStage = stage;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadCards();
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if (id === 'screen-log') renderLog();
}

function goBackToCards() { showScreen('screen-tuning'); }
