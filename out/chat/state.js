"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setLastQuickReply = setLastQuickReply;
exports.getLastQuickReply = getLastQuickReply;
let last;
function setLastQuickReply(spec) {
    last = { spec, storedAt: Date.now() };
}
function getLastQuickReply() {
    return last;
}
//# sourceMappingURL=state.js.map