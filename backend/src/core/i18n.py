"""Messages d'erreur de l'API dans les deux langues (français par défaut, arabe si demandé).

La langue vient de l'en-tête « Accept-Language » envoyé par le frontend. Les routes gardent
leurs messages français : ils sont traduits une seule fois, dans les gestionnaires d'erreurs
de main.py, pour tous les endpoints.
"""

import re

from fastapi import Request

LANGUES = ("fr", "ar")

# Message français exact (tel que levé par les routes et les services) -> arabe.
MESSAGES_AR: dict[str, str] = {
    "a reservation is always for exactly one copy": "الحجز يخص نسخة واحدة دائمًا",
    "Accès réservé au super administrateur": "الوصول مقتصر على المشرف العام",
    "Accès réservé aux administrateurs": "الوصول مقتصر على المسؤولين",
    "Amende introuvable": "الغرامة غير موجودة",
    "Aucun panier actif": "لا توجد سلة نشطة",
    "Auteur introuvable": "المؤلف غير موجود",
    "Catégorie introuvable": "التصنيف غير موجود",
    "Ce code-barres existe déjà": "هذا الرمز الشريطي موجود بالفعل",
    "Ce compte a un historique (emprunts, réservations, paniers ou commandes) et ne peut pas être supprimé": "لهذا الحساب سجلّ (إعارات أو حجوزات أو سلال أو طلبات) ولا يمكن حذفه",
    "Ce compte ne peut pas se connecter par cet espace": "لا يمكن لهذا الحساب الدخول من هذه المساحة",
    "Ce livre a un historique (emprunts, réservations, paniers ou commandes) et ne peut pas être supprimé": "لهذا الكتاب سجلّ (إعارات أو حجوزات أو سلال أو طلبات) ولا يمكن حذفه",
    "Ce livre est déjà dans la commande": "هذا الكتاب موجود بالفعل في الطلب",
    "Ce livre est déjà dans le panier": "هذا الكتاب موجود بالفعل في السلة",
    "Ce livre est déjà dans vos favoris": "هذا الكتاب موجود بالفعل في مفضلتك",
    "Ce livre n'a pas de prix de vente": "ليس لهذا الكتاب سعر بيع",
    "Ce livre n'est pas dans vos favoris": "هذا الكتاب ليس في مفضلتك",
    "Ce panier n'est plus actif": "هذه السلة لم تعد نشطة",
    "Cet éditeur est utilisé par des livres et ne peut pas être supprimé": "هذا الناشر مرتبط بكتب ولا يمكن حذفه",
    "Cet emprunt a des amendes et ne peut pas être supprimé": "لهذه الإعارة غرامات ولا يمكن حذفها",
    "Cet emprunt est déjà clôturé": "هذه الإعارة مغلقة بالفعل",
    "Cet exemplaire a déjà été emprunté et ne peut pas être supprimé": "أُعيرت هذه النسخة من قبل ولا يمكن حذفها",
    "Cet exemplaire n'est pas disponible": "هذه النسخة غير متاحة",
    "Cette catégorie est utilisée par des livres et ne peut pas être supprimée": "هذا التصنيف مرتبط بكتب ولا يمكن حذفه",
    "Cette catégorie existe déjà": "هذا التصنيف موجود بالفعل",
    "Cette réservation est déjà honorée": "هذا الحجز مُنجز بالفعل",
    "Commande introuvable": "الطلب غير موجود",
    "Compte désactivé": "الحساب معطّل",
    "date_retour_prevue must be on or after date_emprunt": "يجب أن يكون تاريخ الإرجاع المتوقع في نفس يوم الإعارة أو بعده",
    "Éditeur introuvable": "الناشر غير موجود",
    "Email ou mot de passe incorrect": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    "Emprunt introuvable": "الإعارة غير موجودة",
    "Exemplaire introuvable": "النسخة غير موجودة",
    "Jeton invalide ou expiré": "رمز الدخول غير صالح أو منتهي",
    "La date de retour ne peut pas précéder la date d'emprunt": "لا يمكن أن يسبق تاريخ الإرجاع تاريخ الإعارة",
    "La date de retour prévue doit être après la date d'emprunt": "يجب أن يكون تاريخ الإرجاع المتوقع بعد تاريخ الإعارة",
    "Le panier est vide": "السلة فارغة",
    "Le rôle super administrateur ne peut pas être attribué": "لا يمكن إسناد دور المشرف العام",
    "Le super administrateur ne peut pas supprimer son propre compte": "لا يمكن للمشرف العام حذف حسابه الخاص",
    "Les lignes ne peuvent être modifiées qu'en attente": "لا يمكن تعديل البنود إلا وهي قيد الانتظار",
    "Ligne introuvable": "البند غير موجود",
    "Livre introuvable": "الكتاب غير موجود",
    "Mot de passe actuel incorrect": "كلمة المرور الحالية غير صحيحة",
    "Panier introuvable": "السلة غير موجودة",
    "password must be at most 72 bytes": "يجب ألا تتجاوز كلمة المرور 72 بايت",
    "prix_min doit être inférieur ou égal à prix_max": "يجب أن يكون السعر الأدنى أقل من السعر الأقصى أو مساويًا له",
    "Réservation introuvable": "الحجز غير موجود",
    "Session invalide ou expirée, reconnectez-vous": "الجلسة غير صالحة أو منتهية، سجّل الدخول من جديد",
    "Seul le super administrateur peut changer le rôle d'un compte": "المشرف العام وحده يمكنه تغيير دور الحساب",
    "Seul un administrateur peut faire avancer la commande": "المسؤول وحده يمكنه نقل الطلب إلى المرحلة التالية",
    "Seule une commande annulée peut être supprimée": "لا يمكن حذف إلا طلب ملغى",
    "Un compte existe déjà avec cet email": "يوجد حساب بهذا البريد الإلكتروني بالفعل",
    "Un livre du panier n'a pas de prix": "ليس لأحد كتب السلة سعر",
    "Un livre existe déjà avec cet ISBN": "يوجد كتاب بهذا الرقم الدولي ISBN بالفعل",
    "Un livre n'apparaît qu'une fois par commande": "لا يظهر الكتاب إلا مرة واحدة في كل طلب",
    "Un livre ne peut apparaître qu'une fois dans une commande": "لا يمكن أن يظهر الكتاب إلا مرة واحدة في الطلب",
    "Un ou plusieurs auteurs sont introuvables": "مؤلف واحد أو أكثر غير موجود",
    "Un panier validé ne peut pas être supprimé": "لا يمكن حذف سلة مؤكدة",
    "Une réservation concerne un seul exemplaire": "الحجز يخص نسخة واحدة فقط",
    "Une réservation est déjà en cours pour un des livres": "يوجد حجز جارٍ بالفعل لأحد الكتب",
    "Une réservation honorée ne peut pas être supprimée": "لا يمكن حذف حجز مُنجز",
    "Utilisateur introuvable": "المستخدم غير موجود",
    "Utilisateur introuvable ou désactivé": "المستخدم غير موجود أو معطّل",
    "Vous avez déjà un panier actif": "لديك سلة نشطة بالفعل",
    "Vous avez déjà une réservation en cours pour ce livre": "لديك حجز جارٍ بالفعل لهذا الكتاب",
    "Vous devez changer votre mot de passe avant de continuer": "يجب تغيير كلمة المرور قبل المتابعة",
    "Vous ne pouvez annuler qu'une commande en attente": "يمكنك إلغاء الطلب الذي في الانتظار فقط",
    "Vous ne pouvez pas modifier votre propre rôle ou statut": "لا يمكنك تعديل دورك أو حالتك الخاصة",
}

# Messages qui contiennent une valeur (titre, nom de champ, états...) : motif -> gabarit arabe.
MOTIFS_AR: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"^Stock insuffisant pour « (?P<titre>.+) » \(disponible : (?P<n>\d+)\)$"),
        "مخزون غير كافٍ لـ« {titre} » (المتاح: {n})",
    ),
    (
        re.compile(r"^Passage de « (?P<a>.+) » à « (?P<b>.+) » impossible$"),
        "الانتقال من « {a} » إلى « {b} » غير ممكن",
    ),
    (re.compile(r"^(?P<champ>.+) ne peut pas être vide$"), "{champ} لا يمكن أن يكون فارغًا"),
]

# Messages de validation FastAPI / Pydantic (en anglais) -> arabe.
VALIDATION_AR: dict[str, str] = {
    "Field required": "حقل مطلوب",
    "Input should be a valid string": "يجب أن تكون القيمة نصًا",
    "Input should be a valid integer": "يجب أن تكون القيمة عددًا صحيحًا",
    "Input should be a valid number": "يجب أن تكون القيمة رقمًا",
    "Input should be a valid boolean": "يجب أن تكون القيمة صحيحة أو خاطئة",
    "Input should be a valid date": "يجب أن يكون التاريخ صالحًا",
    "Input should be a valid list": "يجب أن تكون القيمة قائمة",
    "Input should be a valid dictionary or object to extract fields from": "يجب أن تكون القيمة كائنًا صالحًا",
}
MOTIFS_VALIDATION_AR: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"^String should have at least (?P<n>\d+) characters?$"), "يجب أن يحتوي النص على {n} حرفًا على الأقل"),
    (re.compile(r"^String should have at most (?P<n>\d+) characters?$"), "يجب ألا يتجاوز النص {n} حرفًا"),
    (re.compile(r"^Input should be greater than or equal to (?P<n>.+)$"), "يجب أن تكون القيمة أكبر من أو تساوي {n}"),
    (re.compile(r"^Input should be greater than (?P<n>.+)$"), "يجب أن تكون القيمة أكبر من {n}"),
    (re.compile(r"^Input should be less than or equal to (?P<n>.+)$"), "يجب أن تكون القيمة أصغر من أو تساوي {n}"),
    (re.compile(r"^value is not a valid email address"), "عنوان البريد الإلكتروني غير صالح"),
]


def langue_requete(request: Request) -> str:
    """Langue demandée par le client : « ar » si l'en-tête commence par ar, sinon « fr »."""
    premiere = request.headers.get("accept-language", "").split(",")[0].split(";")[0].strip().lower()
    return "ar" if premiere.startswith("ar") else "fr"


def _appliquer_motif(message: str, motifs: list[tuple[re.Pattern[str], str]]) -> str | None:
    for motif, gabarit in motifs:
        correspondance = motif.match(message)
        if correspondance:
            return gabarit.format(**correspondance.groupdict())
    return None


def traduire_detail(message: str, langue: str) -> str:
    """Message d'erreur HTTP (« detail ») dans la langue demandée. Sans traduction connue : texte d'origine."""
    if langue != "ar":
        return message
    if message in MESSAGES_AR:
        return MESSAGES_AR[message]
    return _appliquer_motif(message, MOTIFS_AR) or message


def traduire_validation(message: str, langue: str) -> str:
    """Message d'une erreur de validation (422) dans la langue demandée."""
    if langue != "ar":
        return message
    if message in VALIDATION_AR:
        return VALIDATION_AR[message]
    if message.startswith("Value error, "):
        interne = message.removeprefix("Value error, ")
        return MESSAGES_AR.get(interne) or _appliquer_motif(interne, MOTIFS_AR) or "قيمة غير صالحة"
    return _appliquer_motif(message, MOTIFS_VALIDATION_AR) or "قيمة غير صالحة"
