const STORAGE_KEY = "ame-language";
const registryUrl = "./config/indian-languages.json";
const saved = localStorage.getItem(STORAGE_KEY);
const browserCode = (navigator.languages?.[0] || navigator.language || "en").split("-")[0].toLowerCase();
const supportedCodes = new Set(["as","bn","brx","doi","gu","hi","kn","ks","kok","mai","ml","mni","mr","ne","or","pa","sa","sat","sd","ta","te","ur","en"]);

async function initialiseLanguageModule() {
  const response = await fetch(registryUrl);
  if (!response.ok) throw new Error("Could not load language registry");
  const registry = await response.json();
  const languages = registry.languages || [];
  const initial = languages.some(item => item.code === saved) ? saved :
    (supportedCodes.has(browserCode) && languages.some(item => item.code === browserCode) ? browserCode : "en");
  const interfaceSelect = document.getElementById("uiLanguage");
  const campaignSelect = document.getElementById("language");

  for (const language of languages) {
    const label = language.nativeName ? language.name + " — " + language.nativeName : language.name;
    for (const select of [interfaceSelect, campaignSelect]) {
      const option = document.createElement("option");
      option.value = language.code;
      option.textContent = label;
      select.appendChild(option);
    }
  }

  interfaceSelect.value = initial;
  campaignSelect.value = initial;
  document.documentElement.lang = initial;
  localStorage.setItem(STORAGE_KEY, initial);

  const updateLanguage = code => {
    if (!languages.some(item => item.code === code)) return;
    interfaceSelect.value = code;
    campaignSelect.value = code;
    document.documentElement.lang = code;
    localStorage.setItem(STORAGE_KEY, code);
    window.dispatchEvent(new CustomEvent("ame-language-change", { detail: { code, language: languages.find(item => item.code === code) } }));
  };

  interfaceSelect.addEventListener("change", () => updateLanguage(interfaceSelect.value));
  campaignSelect.addEventListener("change", () => updateLanguage(campaignSelect.value));
  window.addEventListener("ame-language-change", event => {
    if (event.detail?.code) {
      interfaceSelect.value = event.detail.code;
      campaignSelect.value = event.detail.code;
      document.documentElement.lang = event.detail.code;
    }
  });
  window.dispatchEvent(new CustomEvent("ame-language-ready", { detail: { code: initial, languages } }));
}

initialiseLanguageModule().catch(error => {
  const status = document.getElementById("languageStatus");
  if (status) status.textContent = "Language options could not be loaded: " + error.message;
});
