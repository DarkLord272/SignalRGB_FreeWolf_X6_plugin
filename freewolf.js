export function Name() { return "Free Wolf X6"; }
export function Publisher() { return "Dark_Lord272"; }
export function VendorId() { return 0x1D57; }
export function ProductId() { return 0xFA61; }
export function Type() { return "Hid"; }

export function Size() { return [1, 1]; }
export function LedNames() { return ["Mouse RGB"]; }
export function LedPositions() { return [[0, 0]]; }
export function DefaultPosition() { return [0, 0]; }
export function DefaultScale() { return 8.0; }

export function Validate(endpoint) {
    return endpoint.interface === 2;
}

export function ControllableParameters() {
    return [
        {
            property: "LightingMode",
            group: "lighting",
            label: "Lighting Source",
            type: "combobox",
            values: ["Canvas", "Forced"],
            default: "Canvas"
        },
        {
            property: "EffectMode",
            group: "lighting",
            label: "Hardware Effect",
            type: "combobox",
            values: [
                "Static",
                "Effect 0x03",
                "Effect 0x04",
                "Effect 0x07",
                "Effect 0x08"
            ],
            default: "Static"
        },
        {
            property: "forcedColor",
            group: "lighting",
            label: "Forced Color",
            type: "color",
            default: "#00AEEF"
        },
        {
            property: "shutdownColor",
            group: "lighting",
            label: "Shutdown Color",
            type: "color",
            default: "#000000"
        },
        {
            property: "EnableVerboseLog",
            group: "debug",
            label: "Verbose Log",
            type: "boolean",
            default: false
        }
    ];
}

const INIT_REPORT = [0x0C, 0x04, 0x01, 0x05];

let initDone = false;
let lastSent = "";

function log(msg) {
    if (EnableVerboseLog) {
        device.log(msg);
    }
}

function clampByte(v) {
    if (v < 0) return 0;
    if (v > 255) return 255;
    return v & 0xFF;
}

function hexToRgbLocal(hex) {
    const clean = hex.replace("#", "");
    return [
        parseInt(clean.substring(0, 2), 16),
        parseInt(clean.substring(2, 4), 16),
        parseInt(clean.substring(4, 6), 16)
    ];
}

function currentRgb() {
    if (LightingMode === "Forced") {
        return hexToRgbLocal(forcedColor);
    }
    return device.color(0, 0);
}

function effectCode() {
    switch (EffectMode) {
        case "Effect 0x03": return 0x03;
        case "Effect 0x04": return 0x04;
        case "Effect 0x07": return 0x07;
        case "Effect 0x08": return 0x08;
        case "Static":
        default: return 0x01;
    }
}

function sendReport(bytes) {
    log(`TX ${bytes.map(v => v.toString(16).padStart(2, "0")).join(" ")}`);
    device.send_report(bytes, bytes.length);
}

function buildReport(mode, r, g, b) {
    return [
        0x05, 0x0D, 0x01, mode, 0x04, 0x08,
        clampByte(r), clampByte(g), clampByte(b),
        0x01, 0x01, 0x00, 0x00
    ];
}

function ensureInitialized() {
    if (initDone) return;
    sendReport(INIT_REPORT);
    initDone = true;
}

function sendState(r, g, b) {
    const mode = effectCode();
    const key = `${mode}:${r}:${g}:${b}`;
    if (key === lastSent) return;

    
    sendReport(buildReport(mode, r, g, b));
    lastSent = key;
}

export function Initialize() {
    const rgb = currentRgb();
    sendState(rgb[0], rgb[1], rgb[2]);
}

export function Render() {
    const rgb = currentRgb();
    sendState(rgb[0], rgb[1], rgb[2]);
}

export function Shutdown() {
    const rgb = hexToRgbLocal(shutdownColor);
    sendReport(buildReport(0x01, rgb[0], rgb[1], rgb[2]));
}