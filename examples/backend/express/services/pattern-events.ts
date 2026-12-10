// Event names kept as plain constants in a module of their own. patterns imports them as
// `import * as PatternNames`, and eventra-cli 2.7.12 reads PatternNames.STAR.
export const STAR = "express_import_star";
