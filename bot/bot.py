#!/usr/bin/env python3
"""Telegram-бот Випассана — двуязычная версия (Русский / English).

Обновлённый бот для проекта petr1ov/vipassana:
- Выбор языка при /start, по команде /lang и кнопкой «🌐 Язык / Language»
- Сохранение выбранного языка пользователя в user_langs.json
- Полный перевод всех меню, разделов и ответов на русский и английский
- Двуязычный поиск по базе знаний (question/answer + question_en/answer_en)
- Передача языка ?lang=ru|en при открытии Mini App (если задан MINIAPP_URL)
"""
import asyncio
import json
import logging
import os
import re
from pathlib import Path
from typing import Optional

from aiogram import Bot, Dispatcher, F, types
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import Command
from aiogram.types import KeyboardButton, ReplyKeyboardMarkup, ReplyKeyboardRemove, WebAppInfo

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("vipassana_bot")

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
ALLOWED_USER = int(os.getenv("ALLOWED_USER", "0") or 0)  # 0 = открыт для всех
API_BASE = os.getenv("MINIAPP_API", "http://127.0.0.1:3000/api").rstrip("/")
MINIAPP_URL = os.getenv("MINIAPP_URL", "").strip()

BASE_DIR = Path(__file__).resolve().parent
KB_JSONL = BASE_DIR / "kb" / "questions.jsonl"
REGIONS_JSON = BASE_DIR / "kb" / "regions.json"
MENU_JSON = BASE_DIR / "kb" / "menu_config.json"
LANGS_FILE = BASE_DIR / "user_langs.json"

BTN_LANG_RU = "🇷🇺 Русский"
BTN_LANG_EN = "🇬🇧 English"
BTN_SWITCH_LANG = "🌐 Язык / Language"

STOP_WORDS = {
    # Russian
    "что", "как", "где", "когда", "можно", "нужно", "ли", "на", "в", "во", "и", "или", "не", "но",
    "а", "с", "со", "по", "для", "от", "до", "из", "у", "к", "о", "об", "это", "все", "всё", "если",
    "есть", "быть", "при", "про", "курс", "курсе", "курса", "випассана", "випассаны", "подскажите",
    # English
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "can", "you",
    "your", "about", "what", "when", "where", "how", "does", "have", "course", "vipassana", "please",
}

SYNONYMS = {
    # Russian
    "стоит": "стоимость", "цена": "стоимость", "бесплатно": "стоимость", "платно": "стоимость", "оплата": "стоимость",
    "записаться": "регистрация", "попасть": "регистрация", "анкета": "регистрация", "заявка": "регистрация",
    "длится": "длительность", "дней": "длительность", "долго": "длительность",
    "молчать": "тишина", "тихо": "тишина", "разговаривать": "тишина", "говорить": "тишина", "общаться": "тишина",
    "расписание": "расписание", "курсы": "расписание", "следующий": "расписание",
    "екатеринбург": "екатеринбург", "екб": "екатеринбург", "урал": "екатеринбург",
    "тюмень": "тюмень", "челябинск": "челябинск",
    "дети": "дети", "детский": "дети", "ребенок": "дети", "анапана": "дети",
    "йога": "йога", "бег": "спорт", "зарядка": "спорт",
    "лекарства": "лекарства", "питание": "питание", "еда": "питание",
    "здоровье": "здоровье", "депрессия": "здоровье", "беременность": "здоровье",
    "одежда": "одежда", "вещи": "вещи", "взять": "вещи",
    "ожидание": "ожидание", "очередь": "ожидание",
    "служащие": "служение", "волонтер": "служение", "служить": "служение",
    "пожертвование": "пожертвование", "дана": "пожертвование", "донат": "пожертвование",
    # English
    "cost": "price", "fee": "price", "free": "price", "pay": "price", "money": "price",
    "apply": "registration", "signup": "registration", "register": "registration", "form": "registration",
    "silent": "silence", "talk": "silence", "speak": "silence", "phone": "phone",
    "dates": "schedule", "next": "schedule", "upcoming": "schedule",
    "yekaterinburg": "ekaterinburg", "ekb": "ekaterinburg", "ural": "ekaterinburg",
    "kids": "children", "child": "children", "anapana": "children",
    "food": "food", "meals": "food", "vegetarian": "food",
    "serve": "serving", "server": "serving", "volunteer": "serving",
    "donate": "donation", "dana": "donation",
}

TEXTS = {
    "ru": {
        "lang_saved": "Язык установлен: <b>Русский</b>.",
        "greeting": (
            "Здравствуйте!\n\n"
            "Рады приветствовать вас в спокойном пространстве практики.\n\n"
            "Медитация Випассана — традиционная техника очищения ума и развития осознанности, "
            "как ей обучает С. Н. Гоенка в традиции Саяджи У Ба Кхина.\n\n"
            "Вы уже проходили 10-дневный курс или знакомитесь впервые?"
        ),
        "choose_section": "Выберите раздел:",
        "old_welcome": "Рады, что практика остаётся с вами. Что сейчас актуально?",
        "new_welcome": "Добро пожаловать. С чего начнём знакомство?",
        "btn_old": "Были на курсах",
        "btn_new": "Новичок",
        "btn_back": "Назад в меню",
        "btn_miniapp": "Открыть мини-приложение",
        "menu_old": [
            "Поддержать практику",
            "Расписание курсов",
            "Служение на курсе",
            "Пожертвование",
            "Курсы для детей",
            "Задать вопрос",
            "Связаться с организаторами",
            BTN_SWITCH_LANG,
        ],
        "menu_new": [
            "Что такое Випассана",
            "Расписание курсов",
            "Как зарегистрироваться",
            "Стоимость участия",
            "Что взять с собой",
            "Курсы для детей",
            "Задать вопрос",
            "Связаться с организаторами",
            BTN_SWITCH_LANG,
        ],
        "menu_serve": ["Зачем служить", "Регистрация на служение", "Организаторы служения", "Назад в меню"],
        "menu_schedule": ["Екатеринбург", "Другие города", "Назад в меню"],
        "menu_ask_again": ["Задать вопрос", "Назад в меню"],
        "schedule_prompt": "Какой регион вас интересует?",
        "serving_prompt": "Служение — это продолжение практики в действии.\nЧто вас интересует?",
        "ask_prompt": "Напишите вопрос одним сообщением — я поищу ответ в базе знаний.\nЕсли ответа нет, передам его организаторам.",
        "not_found": "В базе пока нет точного ответа на этот вопрос.\nМы передадим его организаторам.\n\nВаш вопрос: <i>{query}</i>",
        "reloaded": "База знаний и меню перезагружены.",
        "support_title": "Совместные регулярные занятия",
        "support_note": "Только для полностью прошедших 10-дневный курс. Записываться не нужно — приходите.",
        "prefix_official": "<b>Официальный ответ:</b>\n\n",
        "prefix_pending": "<b>На согласовании:</b> (уточняется организаторами)\n\n",
        "prefix_none": "<b>Предварительный ответ:</b>\n\n",
        "source_label": "Источник",
        "organizer_hint": "Для индивидуальных уточнений обратитесь к организаторам.",
    },
    "en": {
        "lang_saved": "Language set to: <b>English</b>.",
        "greeting": (
            "Hello!\n\n"
            "Welcome to a calm companion for Vipassana Meditation, "
            "as taught by S. N. Goenka in the tradition of Sayagyi U Ba Khin.\n\n"
            "Have you already completed a 10-day course, or are you new to Vipassana?"
        ),
        "choose_section": "Please choose a section:",
        "old_welcome": "Glad your practice continues. How can we assist you today?",
        "new_welcome": "Welcome. Where would you like to begin?",
        "btn_old": "Old Student",
        "btn_new": "New Student",
        "btn_back": "Back to Menu",
        "btn_miniapp": "Open Mini App",
        "menu_old": [
            "Support Practice",
            "Course Schedule",
            "Dhamma Service",
            "Donation (Dana)",
            "Children's Courses",
            "Ask a Question",
            "Contact Organizers",
            BTN_SWITCH_LANG,
        ],
        "menu_new": [
            "What is Vipassana",
            "Course Schedule",
            "How to Register",
            "Course Cost",
            "What to Bring",
            "Children's Courses",
            "Ask a Question",
            "Contact Organizers",
            BTN_SWITCH_LANG,
        ],
        "menu_serve": ["Why Serve", "Register to Serve", "Service Organizers", "Back to Menu"],
        "menu_schedule": ["Yekaterinburg", "Other Cities", "Back to Menu"],
        "menu_ask_again": ["Ask a Question", "Back to Menu"],
        "schedule_prompt": "Which region would you like to check?",
        "serving_prompt": "Dhamma service is meditation in action.\nWhat would you like to know?",
        "ask_prompt": "Send your question in a single message — I will search the knowledge base.\nIf there is no match, I will forward it to the organizers.",
        "not_found": "There is no exact match in the knowledge base yet.\nWe will forward your inquiry to the organizers.\n\nYour question: <i>{query}</i>",
        "reloaded": "Knowledge base and menus reloaded.",
        "support_title": "Weekly Group Sittings",
        "support_note": "Open exclusively to Old Students who have completed a 10-day course. No registration needed.",
        "prefix_official": "<b>Official Answer:</b>\n\n",
        "prefix_pending": "<b>Pending Review:</b> (awaiting organizer confirmation)\n\n",
        "prefix_none": "<b>Draft Answer:</b>\n\n",
        "source_label": "Source",
        "organizer_hint": "For personal guidance, please contact the course organizers.",
    },
}


class UserPrefs:
    """Persistent user language and role store."""

    def __init__(self, path: Path):
        self.path = path
        self.data: dict[str, dict] = {}
        self._load()

    def _load(self):
        if self.path.exists():
            try:
                self.data = json.loads(self.path.read_text(encoding="utf-8"))
            except Exception as exc:
                log.warning("Failed to load user_langs.json: %s", exc)
                self.data = {}

    def _save(self):
        try:
            self.path.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
        except OSError as exc:
            log.warning("Failed to save user_langs.json: %s", exc)

    def get_lang(self, uid: int, fallback_code: Optional[str] = None) -> str:
        entry = self.data.get(str(uid), {})
        if entry.get("lang") in ("ru", "en"):
            return entry["lang"]
        if fallback_code and fallback_code.lower().startswith("en"):
            return "en"
        return "ru"

    def set_lang(self, uid: int, lang: str):
        key = str(uid)
        entry = self.data.get(key, {})
        entry["lang"] = "en" if lang == "en" else "ru"
        self.data[key] = entry
        self._save()

    def get_role(self, uid: int) -> str:
        return self.data.get(str(uid), {}).get("role", "old")

    def set_role(self, uid: int, role: str):
        key = str(uid)
        entry = self.data.get(key, {})
        entry["role"] = role
        self.data[key] = entry
        self._save()


prefs = UserPrefs(LANGS_FILE)


def norm(text: str) -> list[str]:
    text = text.lower().replace("ё", "е")
    tokens = []
    for word in re.findall(r"[а-яa-z0-9_]+", text):
        if word in STOP_WORDS or len(word) < 3:
            continue
        mapped = SYNONYMS.get(word)
        if mapped:
            tokens.append(mapped)
        elif re.match(r"^[а-я]+$", word) and len(word) > 4:
            tokens.append(word.rstrip("аеиоуыьй"))
        else:
            tokens.append(word)
    return tokens


class BilingualKB:
    def __init__(self, path: Path):
        self.path = path
        self.rows: list[dict] = []
        self.load()

    def _index(self, rows: list[dict]) -> list[dict]:
        for row in rows:
            combined = " ".join([
                row.get("question", ""),
                row.get("answer", "")[:350],
                row.get("question_en", ""),
                row.get("answer_en", "")[:350],
                row.get("category", ""),
                row.get("region", ""),
            ])
            row["_idx"] = set(norm(combined))
        return rows

    def _fetch_api(self) -> list[dict]:
        try:
            import urllib.request
            with urllib.request.urlopen(API_BASE + "/questions", timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if isinstance(data, list) and data:
                return data
        except Exception as exc:
            log.warning("API KB unavailable (%s), falling back to local file", exc)
        return []

    def load(self):
        rows = self._fetch_api()
        if rows:
            self.rows = self._index(rows)
            return
        if not self.path.exists():
            self.rows = []
            return
        local_rows = []
        for line in self.path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                local_rows.append(json.loads(line))
        self.rows = self._index(local_rows)

    def by_id(self, qid: str) -> Optional[dict]:
        for row in self.rows:
            if row.get("id") == qid:
                return row
        return None

    def search(self, query: str, region: str = "all") -> dict:
        tokens = norm(query)
        if not tokens:
            return {"found": False, "query": query}
        best, best_score = None, 0
        for row in self.rows:
            r = row.get("region", "all")
            if region != "all" and r != "all" and r != region:
                continue
            score = sum(1 for tok in tokens if tok in row["_idx"])
            if score > best_score:
                best, best_score = row, score
        if best and best_score >= 1:
            return {"found": True, **best, "score": best_score}
        return {"found": False, "query": query}


kb = BilingualKB(KB_JSONL)


def load_json(path: Path) -> dict:
    if path == REGIONS_JSON:
        try:
            import urllib.request
            with urllib.request.urlopen(API_BASE + "/regions", timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if isinstance(data, dict) and data.get("regions"):
                return data
        except Exception as exc:
            log.warning("Regions API unavailable (%s), using file", exc)
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


regions_data = load_json(REGIONS_JSON)
menu_cfg = load_json(MENU_JSON)


def rkb(items: list[str], lang: Optional[str] = None, include_miniapp: bool = False) -> ReplyKeyboardMarkup:
    rows = [[KeyboardButton(text=t) for t in items[i:i + 2]] for i in range(0, len(items), 2)]
    if include_miniapp and MINIAPP_URL and lang:
        sep = "&" if "?" in MINIAPP_URL else "?"
        url = f"{MINIAPP_URL}{sep}lang={lang}"
        rows.append([KeyboardButton(text=TEXTS[lang]["btn_miniapp"], web_app=WebAppInfo(url=url))])
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True, is_persistent=True)


def ok(uid: int) -> bool:
    return ALLOWED_USER == 0 or uid == ALLOWED_USER


def format_kb_answer(row: dict, lang: str) -> str:
    t = TEXTS[lang]
    approval = row.get("approval")
    if approval == "official":
        prefix = t["prefix_official"]
    elif approval == "needs_approval":
        prefix = t["prefix_pending"]
    else:
        prefix = t["prefix_none"]

    answer = (row.get("answer_en") or row.get("answer") or "") if lang == "en" else (row.get("answer") or "")
    out = prefix + answer
    if row.get("source"):
        out += f"\n\n<i>{t['source_label']}: {row['source']}</i>"
    if row.get("needs_organizer") or approval != "official":
        out += f"\n\n<i>{t['organizer_hint']}</i>"
    return out


def text_city_ekb(lang: str) -> str:
    e = menu_cfg.get("ekaterinburg", {}) or {}
    url = e.get("schedule_url") or "https://yekaterinburg.ru.dhamma.org/ru/"
    if lang == "en":
        lines = [
            "<b>Yekaterinburg</b>",
            "Courses are held in spring and autumn at a forest retreat site (~100 km from Yekaterinburg).",
            "",
            "Next 10-day course: Jan 30 – Feb 10, 2027 (new & old students).",
            "",
            "Old Student group meditation: Thursday, 19:00–20:05, 62B Sovetskaya St., Apt. 1 (contact: Tanya).",
            "",
            f"Schedule & registration: {url}",
        ]
        if e.get("vk"):
            lines.append(f"VK Community: {e['vk']}")
        return "\n".join(lines)
    lines = [
        "<b>Екатеринбург</b>",
        "Курсы проводятся весной и осенью на загородной лесной площадке (~100 км от Екатеринбурга).",
        "",
        "Ближайший 10-дневный курс: 30 января — 10 февраля 2027 (новые и старые студенты).",
    ]
    if e.get("group_meditation"):
        lines += ["", "Групповая медитация для старых студентов:", e["group_meditation"]]
    lines += ["", f"Расписание и регистрация: {url}"]
    if e.get("vk"):
        lines.append(f"Группа ВК: {e['vk']}")
    return "\n".join(lines)


def text_city_other(lang: str) -> str:
    url = ((menu_cfg.get("other_cities", {}) or {}).get("schedule_url")
           or ("https://www.dhamma.org/en/schedules" if lang == "en" else "https://www.dhamma.org/ru/schedules"))
    if lang == "en":
        return (
            "<b>Other Cities & Worldwide</b>\n\n"
            "Vipassana courses take place across Russia — including the permanent Dhamma Dullabha center "
            "(year-round courses) and regional courses — as well as centers worldwide.\n\n"
            f"Full schedule: {url}"
        )
    return (
        "<b>Другие города</b>\n\n"
        "Курсы проходят в разных городах России, включая постоянный центр "
        "Дхамма Дуллабха (курсы круглый год) и выездные курсы в Ленинградской области.\n\n"
        f"Общее расписание: {url}"
    )


def text_donations(lang: str) -> str:
    d = menu_cfg.get("donations", {}) or {}
    if lang == "en":
        return (
            "<b>Donations (Dana)</b>\n\n"
            "All courses are run strictly on voluntary donations from Old Students who have completed a 10-day course.\n\n"
            "1. Bank transfer: request current details from regional organizers.\n"
            "2. In person: contact the regional coordinators directly.\n\n"
            "Donations are used solely to support future Vipassana courses."
        )
    return (
        "<b>Пожертвование на поддержание курсов</b>\n\n"
        "Курсы существуют только на добровольные пожертвования тех, кто уже прошёл 10-дневный курс.\n\n"
        f"1. Перечисление на счёт: {d.get('account') or 'реквизиты уточняются у организаторов'}\n"
        f"2. Перевод на карту: {d.get('card') or 'реквизиты уточняются у организаторов'}\n"
        "3. Лично — через организаторов региона.\n\n"
        f"{d.get('note') or ''}"
    ).strip()


def text_children(lang: str) -> str:
    url = (menu_cfg.get("ekaterinburg", {}) or {}).get("schedule_url") or "https://www.dhamma.org/ru/schedules"
    if lang == "en":
        return (
            "<b>Children & Teen Anapana Courses</b>\n\n"
            "Gentle, age-appropriate Anapana meditation courses (ages 8–18) introduce awareness of breath "
            "in a calm and welcoming format.\n\n"
            f"Schedule: {url}\nRegistration & questions: reg.ru.dhamma.org@gmail.com"
        )
    return (
        "<b>Курсы для детей и подростков</b>\n\n"
        "Для детей и подростков (8–18 лет) проводятся курсы Анапаны — первые шаги в медитации "
        "в мягкой и бережной форме по возрасту.\n\n"
        f"Расписание: {url}\nЗапись и вопросы — через организаторов региона."
    )


def text_organizers(lang: str) -> str:
    e = menu_cfg.get("ekaterinburg", {}) or {}
    if lang == "en":
        lines = [
            "<b>Regional Organizers (Yekaterinburg)</b>",
            "",
            "• Suren — +7 912 620-00-07",
            "• Alina — +7 922 03-000-84",
            "",
            "Registration email: reg.ru.dhamma.org@gmail.com",
        ]
        if e.get("vk"):
            lines.append(f"VK Community: {e['vk']}")
        return "\n".join(lines)
    lines = ["<b>Организаторы в Екатеринбурге</b>", ""]
    for person in (e.get("organizers") or []):
        if person.get("name"):
            phone = person.get("phone") or "телефон уточняется"
            lines.append(f"• {person['name']} — {phone}")
    lines += ["", "Почта регистрации: reg.ru.dhamma.org@gmail.com"]
    if e.get("vk"):
        lines.append(f"Группа ВК: {e['vk']}")
    return "\n".join(lines)


def text_serving(kind: str, lang: str) -> str:
    url = (menu_cfg.get("ekaterinburg", {}) or {}).get("schedule_url") or "https://www.dhamma.org/ru/schedules"
    if kind == "benefits":
        if lang == "en":
            return (
                "<b>Why Serve on a Course?</b>\n\n"
                "Dhamma service is a living continuation of meditation: you work quietly alongside teachers "
                "and fellow servers to help new students walk the path. Many find that serving deepens equanimity "
                "and clarity just as much as sitting a course."
            )
        return "<b>Служение на курсе</b>\n\n" + ((menu_cfg.get("serving", {}) or {}).get("benefits") or "")
    if kind == "register":
        if lang == "en":
            return (
                "<b>Register for Dhamma Service</b>\n\n"
                "Old Students who have completed at least one 10-day course are welcome to apply to serve.\n\n"
                f"Apply via the schedule: {url}\nSimply select the 'Serve' option on the application form."
            )
        return (
            "<b>Регистрация на служение</b>\n\n"
            "Служить могут те, кто полностью прошёл 10-дневный курс.\n\n"
            f"Подать заявку через расписание: {url}\nВ анкете отметьте участие в качестве служащего."
        )
    return text_organizers(lang)


bot = Bot(token=BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML)) if BOT_TOKEN else None
dp = Dispatcher()


@dp.message(Command("start"))
async def cmd_start(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    await msg.answer(
        "Выберите язык / Choose your language:",
        reply_markup=rkb([BTN_LANG_RU, BTN_LANG_EN]),
    )


@dp.message(Command("lang"))
@dp.message(F.text == BTN_SWITCH_LANG)
async def cmd_lang(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    await msg.answer(
        "Выберите язык / Choose your language:",
        reply_markup=rkb([BTN_LANG_RU, BTN_LANG_EN]),
    )


@dp.message(F.text.in_({BTN_LANG_RU, BTN_LANG_EN}))
async def set_language(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    lang = "en" if msg.text == BTN_LANG_EN else "ru"
    prefs.set_lang(msg.from_user.id, lang)
    t = TEXTS[lang]
    await msg.answer(
        t["lang_saved"] + "\n\n" + t["greeting"],
        reply_markup=rkb([t["btn_old"], t["btn_new"], BTN_SWITCH_LANG], lang=lang, include_miniapp=True),
    )


@dp.message(Command("menu"))
async def cmd_menu(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    lang = prefs.get_lang(msg.from_user.id, msg.from_user.language_code)
    t = TEXTS[lang]
    role = prefs.get_role(msg.from_user.id)
    items = t["menu_new"] if role == "new" else t["menu_old"]
    await msg.answer(t["choose_section"], reply_markup=rkb(items, lang=lang, include_miniapp=True))


@dp.message(Command("reload"))
async def cmd_reload(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    global regions_data, menu_cfg
    kb.load()
    regions_data = load_json(REGIONS_JSON)
    menu_cfg = load_json(MENU_JSON)
    lang = prefs.get_lang(msg.from_user.id, msg.from_user.language_code)
    await msg.answer(TEXTS[lang]["reloaded"])


@dp.message(F.text)
async def handle_all(msg: types.Message):
    if not ok(msg.from_user.id):
        return
    text = (msg.text or "").strip()
    if not text:
        return

    lang = prefs.get_lang(msg.from_user.id, msg.from_user.language_code)
    t = TEXTS[lang]
    back_kb = rkb([t["btn_back"], BTN_SWITCH_LANG])

    if text in (TEXTS["ru"]["btn_old"], TEXTS["en"]["btn_old"]):
        prefs.set_role(msg.from_user.id, "old")
        await msg.answer(t["old_welcome"], reply_markup=rkb(t["menu_old"], lang=lang, include_miniapp=True))
        return

    if text in (TEXTS["ru"]["btn_new"], TEXTS["en"]["btn_new"]):
        prefs.set_role(msg.from_user.id, "new")
        await msg.answer(t["new_welcome"], reply_markup=rkb(t["menu_new"], lang=lang, include_miniapp=True))
        return

    if text in (TEXTS["ru"]["btn_back"], TEXTS["en"]["btn_back"]):
        role = prefs.get_role(msg.from_user.id)
        items = t["menu_new"] if role == "new" else t["menu_old"]
        await msg.answer(t["choose_section"], reply_markup=rkb(items, lang=lang, include_miniapp=True))
        return

    if text in ("Поддержать практику", "Support Practice"):
        e = menu_cfg.get("ekaterinburg", {}) or {}
        gm = (
            "Thursday, 19:00–20:05, 62B Sovetskaya St., Apt. 1 (contact: Tanya)"
            if lang == "en"
            else (e.get("group_meditation") or "")
        )
        await msg.answer(f"<b>{t['support_title']}</b>\n\n{gm}\n\n{t['support_note']}", reply_markup=back_kb)
        return

    if text in ("Расписание курсов", "Course Schedule"):
        await msg.answer(t["schedule_prompt"], reply_markup=rkb(t["menu_schedule"]))
        return

    if text in ("Екатеринбург", "Yekaterinburg"):
        await msg.answer(text_city_ekb(lang), reply_markup=rkb(t["menu_schedule"]))
        return

    if text in ("Другие города", "Other Cities"):
        await msg.answer(text_city_other(lang), reply_markup=rkb(t["menu_schedule"]))
        return

    if text in ("Служение на курсе", "Dhamma Service"):
        await msg.answer(t["serving_prompt"], reply_markup=rkb(t["menu_serve"]))
        return

    if text in ("Зачем служить", "Why Serve"):
        await msg.answer(text_serving("benefits", lang), reply_markup=rkb(t["menu_serve"]))
        return

    if text in ("Регистрация на служение", "Register to Serve"):
        await msg.answer(text_serving("register", lang), reply_markup=rkb(t["menu_serve"]))
        return

    if text in ("Организаторы служения", "Service Organizers"):
        await msg.answer(text_serving("contacts", lang), reply_markup=rkb(t["menu_serve"]))
        return

    if text in ("Пожертвование", "Donation (Dana)"):
        await msg.answer(text_donations(lang), reply_markup=back_kb)
        return

    if text in ("Курсы для детей", "Children's Courses"):
        await msg.answer(text_children(lang), reply_markup=back_kb)
        return

    if text in ("Связаться с организаторами", "Contact Organizers"):
        await msg.answer(text_organizers(lang), reply_markup=back_kb)
        return

    if text in ("Задать вопрос", "Что-то ещё", "Ask a Question"):
        await msg.answer(t["ask_prompt"], reply_markup=ReplyKeyboardRemove())
        return

    # Quick novice FAQ shortcuts
    quick_ids = {
        "Что такое Випассана": "q050",
        "What is Vipassana": "q050",
        "Как зарегистрироваться": "q010",
        "How to Register": "q010",
        "Стоимость участия": "q007",
        "Course Cost": "q007",
        "Что взять с собой": "q047",
        "What to Bring": "q047",
    }
    if text in quick_ids:
        row = kb.by_id(quick_ids[text])
        if row:
            await msg.answer(format_kb_answer(row, lang), reply_markup=rkb(t["menu_ask_again"]))
            return

    # Free-text bilingual KB search
    res = kb.search(text)
    if not res.get("found"):
        await msg.answer(t["not_found"].format(query=text), reply_markup=back_kb)
        return
    await msg.answer(format_kb_answer(res, lang), reply_markup=rkb(t["menu_ask_again"]))


async def main():
    if not bot:
        raise RuntimeError("Set BOT_TOKEN environment variable before running bot.py")
    log.info("Starting bilingual Vipassana Telegram bot (RU/EN)...")
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
