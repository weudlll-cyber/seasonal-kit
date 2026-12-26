import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { barButtonClass } from './barButtonClass.js';
import { HelpPanel } from './HelpPanel.js';
import { useDisclosure } from './useDisclosure.js';
export function HelpButton(p) {
    const help = useDisclosure();
    return (
    // No box of its own: the button is a child of the bar's row. Escape from the panel (a portal) reaches
    // this element through React's tree.
    _jsxs("span", { className: "sk-help", onKeyDown: help.onKeyDown, children: [_jsx("button", { ref: help.button, type: "button", className: barButtonClass(p.buttonClassName, 'sk-help-button'), "aria-label": "Help", "aria-haspopup": "dialog", "aria-expanded": help.open, "aria-controls": help.open ? help.panelId : undefined, "data-sk-block": "help-button", onClick: help.toggle, children: _jsx("span", { "aria-hidden": "true", children: "?" }) }), help.open ? _jsx(HelpPanel, { id: help.panelId, content: p.content, onClose: help.close }) : null] }));
}
