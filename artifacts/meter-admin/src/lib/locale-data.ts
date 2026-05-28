export interface Country {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  currency: string;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export const COUNTRIES: Country[] = [
  { code: "CM", name: "Cameroon", flag: "🇨🇲", dialCode: "+237", currency: "XAF" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬", dialCode: "+234", currency: "NGN" },
  { code: "SN", name: "Senegal", flag: "🇸🇳", dialCode: "+221", currency: "XOF" },
  { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮", dialCode: "+225", currency: "XOF" },
  { code: "GH", name: "Ghana", flag: "🇬🇭", dialCode: "+233", currency: "GHS" },
  { code: "KE", name: "Kenya", flag: "🇰🇪", dialCode: "+254", currency: "KES" },
  { code: "TZ", name: "Tanzania", flag: "🇹🇿", dialCode: "+255", currency: "TZS" },
  { code: "UG", name: "Uganda", flag: "🇺🇬", dialCode: "+256", currency: "UGX" },
  { code: "RW", name: "Rwanda", flag: "🇷🇼", dialCode: "+250", currency: "RWF" },
  { code: "ET", name: "Ethiopia", flag: "🇪🇹", dialCode: "+251", currency: "ETB" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", dialCode: "+27", currency: "ZAR" },
  { code: "EG", name: "Egypt", flag: "🇪🇬", dialCode: "+20", currency: "EGP" },
  { code: "MA", name: "Morocco", flag: "🇲🇦", dialCode: "+212", currency: "MAD" },
  { code: "TN", name: "Tunisia", flag: "🇹🇳", dialCode: "+216", currency: "TND" },
  { code: "DZ", name: "Algeria", flag: "🇩🇿", dialCode: "+213", currency: "DZD" },
  { code: "CD", name: "DR Congo", flag: "🇨🇩", dialCode: "+243", currency: "CDF" },
  { code: "CG", name: "Congo", flag: "🇨🇬", dialCode: "+242", currency: "XAF" },
  { code: "GA", name: "Gabon", flag: "🇬🇦", dialCode: "+241", currency: "XAF" },
  { code: "TD", name: "Chad", flag: "🇹🇩", dialCode: "+235", currency: "XAF" },
  { code: "CF", name: "Central African Republic", flag: "🇨🇫", dialCode: "+236", currency: "XAF" },
  { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶", dialCode: "+240", currency: "XAF" },
  { code: "BJ", name: "Benin", flag: "🇧🇯", dialCode: "+229", currency: "XOF" },
  { code: "BF", name: "Burkina Faso", flag: "🇧🇫", dialCode: "+226", currency: "XOF" },
  { code: "ML", name: "Mali", flag: "🇲🇱", dialCode: "+223", currency: "XOF" },
  { code: "NE", name: "Niger", flag: "🇳🇪", dialCode: "+227", currency: "XOF" },
  { code: "TG", name: "Togo", flag: "🇹🇬", dialCode: "+228", currency: "XOF" },
  { code: "GM", name: "Gambia", flag: "🇬🇲", dialCode: "+220", currency: "GMD" },
  { code: "GN", name: "Guinea", flag: "🇬🇳", dialCode: "+224", currency: "GNF" },
  { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼", dialCode: "+245", currency: "XOF" },
  { code: "SL", name: "Sierra Leone", flag: "🇸🇱", dialCode: "+232", currency: "SLL" },
  { code: "LR", name: "Liberia", flag: "🇱🇷", dialCode: "+231", currency: "LRD" },
  { code: "MR", name: "Mauritania", flag: "🇲🇷", dialCode: "+222", currency: "MRU" },
  { code: "CV", name: "Cape Verde", flag: "🇨🇻", dialCode: "+238", currency: "CVE" },
  { code: "ST", name: "São Tomé & Príncipe", flag: "🇸🇹", dialCode: "+239", currency: "STN" },
  { code: "MZ", name: "Mozambique", flag: "🇲🇿", dialCode: "+258", currency: "MZN" },
  { code: "ZM", name: "Zambia", flag: "🇿🇲", dialCode: "+260", currency: "ZMW" },
  { code: "ZW", name: "Zimbabwe", flag: "🇿🇼", dialCode: "+263", currency: "ZWL" },
  { code: "MW", name: "Malawi", flag: "🇲🇼", dialCode: "+265", currency: "MWK" },
  { code: "BW", name: "Botswana", flag: "🇧🇼", dialCode: "+267", currency: "BWP" },
  { code: "NA", name: "Namibia", flag: "🇳🇦", dialCode: "+264", currency: "NAD" },
  { code: "LS", name: "Lesotho", flag: "🇱🇸", dialCode: "+266", currency: "LSL" },
  { code: "SZ", name: "Eswatini", flag: "🇸🇿", dialCode: "+268", currency: "SZL" },
  { code: "AO", name: "Angola", flag: "🇦🇴", dialCode: "+244", currency: "AOA" },
  { code: "MG", name: "Madagascar", flag: "🇲🇬", dialCode: "+261", currency: "MGA" },
  { code: "MU", name: "Mauritius", flag: "🇲🇺", dialCode: "+230", currency: "MUR" },
  { code: "SC", name: "Seychelles", flag: "🇸🇨", dialCode: "+248", currency: "SCR" },
  { code: "KM", name: "Comoros", flag: "🇰🇲", dialCode: "+269", currency: "KMF" },
  { code: "DJ", name: "Djibouti", flag: "🇩🇯", dialCode: "+253", currency: "DJF" },
  { code: "ER", name: "Eritrea", flag: "🇪🇷", dialCode: "+291", currency: "ERN" },
  { code: "SO", name: "Somalia", flag: "🇸🇴", dialCode: "+252", currency: "SOS" },
  { code: "SS", name: "South Sudan", flag: "🇸🇸", dialCode: "+211", currency: "SSP" },
  { code: "SD", name: "Sudan", flag: "🇸🇩", dialCode: "+249", currency: "SDG" },
  { code: "LY", name: "Libya", flag: "🇱🇾", dialCode: "+218", currency: "LYD" },
  { code: "FR", name: "France", flag: "🇫🇷", dialCode: "+33", currency: "EUR" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", dialCode: "+44", currency: "GBP" },
  { code: "DE", name: "Germany", flag: "🇩🇪", dialCode: "+49", currency: "EUR" },
  { code: "US", name: "United States", flag: "🇺🇸", dialCode: "+1", currency: "USD" },
  { code: "CA", name: "Canada", flag: "🇨🇦", dialCode: "+1", currency: "CAD" },
  { code: "IN", name: "India", flag: "🇮🇳", dialCode: "+91", currency: "INR" },
  { code: "CN", name: "China", flag: "🇨🇳", dialCode: "+86", currency: "CNY" },
  { code: "JP", name: "Japan", flag: "🇯🇵", dialCode: "+81", currency: "JPY" },
  { code: "BR", name: "Brazil", flag: "🇧🇷", dialCode: "+55", currency: "BRL" },
  { code: "MX", name: "Mexico", flag: "🇲🇽", dialCode: "+52", currency: "MXN" },
  { code: "AE", name: "UAE", flag: "🇦🇪", dialCode: "+971", currency: "AED" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", dialCode: "+966", currency: "SAR" },
  { code: "QA", name: "Qatar", flag: "🇶🇦", dialCode: "+974", currency: "QAR" },
  { code: "TR", name: "Turkey", flag: "🇹🇷", dialCode: "+90", currency: "TRY" },
  { code: "NG2", name: "—— More coming soon ——", flag: "🌍", dialCode: "", currency: "" },
];

export const CURRENCIES: Currency[] = [
  { code: "XAF", name: "Central African CFA Franc", symbol: "FCFA" },
  { code: "XOF", name: "West African CFA Franc", symbol: "CFA" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵" },
  { code: "ZAR", name: "South African Rand", symbol: "R" },
  { code: "EGP", name: "Egyptian Pound", symbol: "£" },
  { code: "MAD", name: "Moroccan Dirham", symbol: "د.م." },
  { code: "TZS", name: "Tanzanian Shilling", symbol: "TSh" },
  { code: "UGX", name: "Ugandan Shilling", symbol: "USh" },
  { code: "RWF", name: "Rwandan Franc", symbol: "FRw" },
  { code: "ETB", name: "Ethiopian Birr", symbol: "Br" },
  { code: "DZD", name: "Algerian Dinar", symbol: "دج" },
  { code: "TND", name: "Tunisian Dinar", symbol: "د.ت" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
];

export const LANGUAGES = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "sw", label: "Kiswahili", flag: "🇹🇿" },
];

export function getCountry(code: string): Country | undefined {
  return COUNTRIES.find(c => c.code === code);
}

export function getCurrency(code: string): Currency | undefined {
  return CURRENCIES.find(c => c.code === code);
}
