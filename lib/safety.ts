const CRISIS_KEYWORDS = [
    "suicide", "kill myself", "end my life", "self harm", "self-harm",
    "hurt myself", "want to die", "can't go on"
  ];
  
  export function isCrisis(text: string) {
    const t = text.toLowerCase();
    return CRISIS_KEYWORDS.some(k => t.includes(k));
  }
  
  export function crisisMessage() {
    return `I’m really sorry you’re feeling this way. I can’t help with anything that involves harming yourself, but you don’t have to handle this alone.
  
  If you’re in immediate danger, call your local emergency number right now.
  
  If you’re in Canada, you can call or text 9-8-8 (Suicide Crisis Helpline) anytime, 24/7.
  If you’d like, tell me your country/city and I can share more local options.
  
  Right now: are you safe, and is someone nearby who can be with you?`;
  }