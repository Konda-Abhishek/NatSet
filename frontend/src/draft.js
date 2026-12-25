// What someone typed on the landing page, kept until they post the project.
const KEY = "projectDraft";

export const saveDraft = (draft) => sessionStorage.setItem(KEY, JSON.stringify(draft));

export const readDraft = () => JSON.parse(sessionStorage.getItem(KEY));

export const clearDraft = () => sessionStorage.removeItem(KEY);
