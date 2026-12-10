const translit: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
}

function slug(value: string, max = 6): string {
  return value
    .trim()
    .toLowerCase()
    .split('')
    .map((ch) => translit[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '')
    .toUpperCase()
    .slice(0, max)
}

const kindCodes: Record<string, string> = {
  'Бусина': 'BUS',
  'Бусина натуральный камень': 'KAM',
  'Фурнитура': 'FUR',
  'Цепь': 'CHN',
  'Расходники': 'RSH',
  'Упаковка': 'PKG',
  'Инструмент': 'TLS',
}

export function generateMaterialSku(form: {
  name?: string | null
  kind?: string | null
  category?: string | null
  shape?: string | null
  finish?: string | null
  size?: string | null
  color?: string | null
}) {
  const kindCode = form.kind ? (kindCodes[form.kind] ?? (slug(form.kind, 3) || 'MATL')) : 'MATL'
  const parts = [kindCode]

  if (form.category) parts.push(slug(form.category, 4))
  if (form.shape) parts.push(slug(form.shape, 4))
  if (form.finish) parts.push(slug(form.finish, 4))
  if (form.name) parts.push(slug(form.name, 4))
  if (form.size) parts.push(slug(form.size, 4))
  if (form.color) parts.push(slug(form.color, 4))

  parts.push(String(Math.floor(1000 + Math.random() * 9000)))
  return parts.filter(Boolean).join('-')
}

export const materialKindOptions = [
  'Бусина',
  'Бусина натуральный камень',
  'Фурнитура',
  'Цепь',
  'Расходники',
  'Упаковка',
  'Инструмент',
  'Другое',
].map((value) => ({ label: value, value }))

export const categoriesByKind: Record<string, { label: string; value: string }[]> = {
  'Бусина': ['Стекло', 'Хрусталь', 'Керамика', 'Майорка', 'Металл', 'Другое']
    .map((value) => ({ label: value, value })),
  'Бусина натуральный камень': ['Перламутр', 'Речной жемчуг', 'Гематин', 'Циркон/Фианит', 'Цитрин', 'Кошачий глаз', 'Тигровый глаз', 'Шпинель', 'Авантюрин', 'Другое']
    .map((value) => ({ label: value, value })),
  'Фурнитура': ['Швензы', 'Замки', 'Подвеска', 'Кольца', 'Бейлы', 'Шапочки для бусин', 'Коннекторы', 'Другое']
    .map((value) => ({ label: value, value })),
  'Цепь': ['Готовая цепочка', 'Цепь метражом', 'Другое']
    .map((value) => ({ label: value, value })),
  'Расходники': ['Ювелирный тросик', 'Протекторы', 'Кримпы', 'Соединительные колечки', 'Обжимные бусины', 'Пины', 'Шапочки для бусин', 'Другое']
    .map((value) => ({ label: value, value })),
  'Упаковка': ['Пакеты', 'Коробки', 'Бирки', 'Другое']
    .map((value) => ({ label: value, value })),
  'Инструмент': ['Плоскогубцы', 'Кусачки', 'Зажимы', 'Другое']
    .map((value) => ({ label: value, value })),
  'Другое': ['Другое'].map((value) => ({ label: value, value })),
}

export function getShapeOptions(kind?: string | null, category?: string | null) {
  if (category === 'Швензы') {
    return ['Конго', 'Английский замок', 'Французский замок', 'Крючок', 'Гвоздики (пусеты)', 'Кольца', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  if (category === 'Замки') {
    return ['Карабин', 'Тогл', 'Магнитный', 'Крючок', 'Коробочка', 'Слайдер', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  if (kind === 'Бусина' || kind === 'Бусина натуральный камень') {
    return ['Шар', 'Граненый шар', 'Куб', 'Трубочка', 'Сердце', 'Рондель', 'Биконус', 'Капля', 'Квадрат', 'Монетка', 'Чипсы', 'Треугольник', 'Колесо', 'Бочонок', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  if (category === 'Подвеска' || category === 'Коннекторы' || category === 'Тогл') {
    return ['Сердце', 'Солнце', 'Квадрат', 'Круг', 'Капля', 'Звезда', 'Луна', 'Цветок', 'Бабочка', 'Ромб', 'Ракушка', 'Овал', 'Снежинка', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  if (category === 'Пины') {
    return ['Шляпка', 'Шар', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  return []
}

export function getFinishOptions(kind?: string | null, category?: string | null) {
  if (category === 'Швензы' || category === 'Тогл') {
    return ['Без декора', 'С кристаллами', 'С эмалью', 'С перламутром', 'Другое']
      .map((v) => ({ label: v, value: v }))
  }
  return []
}

export function getCategoryOptions(kind?: string | null) {
  if (!kind) return []
  return categoriesByKind[kind] ?? []
}

export const colorOptions = [
  'Родий',
  'Золотой',
  'Серебряный',
  'Чёрный',
  'Белый',
  'Прозрачный',
  'Красный',
  'Синий',
  'Голубой',
  'Светло-зеленый',
  'Зелёный',
  'Розовый',
  'Сиреневый',
  'Фиолетовый',
  'Желтый',
  'Оранжевый',
  'Персиковый',
  'Серый',
  'Мультиколор',
  'Бирюзовый',
  'Молочный',
  'Другое',
].map((value) => ({ label: value, value }))

export const unitOptions = [
  'шт',
  'мм',
  'см',
  'м',
  'г',
  'уп',
].map((value) => ({ label: value, value }))