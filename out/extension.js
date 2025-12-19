"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const commands_1 = require("./commands");
const participant_1 = require("./chat/participant");
function activate(context) {
    (0, commands_1.registerCommands)(context);
    (0, participant_1.createQuickRepliesParticipant)(context);
}
function deactivate() {
    // no-op
}
//# sourceMappingURL=extension.js.map