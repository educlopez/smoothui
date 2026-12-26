/**
 * macOS application icons, for any demo that shows a row of apps — the dock
 * above all. Real icons rather than invented squares, because a dock only reads
 * as a dock when the icons are ones you recognise.
 *
 * SmoothUI serves transparent 192px PNGs for high-density displays.
 *
 * These are Apple’s marks, used here to illustrate the components. Fine for
 * demos on our own site; think twice before making one a shipped default in a
 * component the registry distributes.
 */

export interface AppIcon {
  /** Slug, and the filename. Stable — safe to use as a React key. */
  id: string;
  name: string;
  src: string;
}

export const appIcons: AppIcon[] = [
  {
    id: "activity-monitor",
    name: "Activity Monitor",
    src: "/examples/app-icons/activity-monitor.png",
  },
  {
    id: "airport-utility",
    name: "Airport Utility",
    src: "/examples/app-icons/airport-utility.png",
  },
  {
    id: "app-store",
    name: "App Store",
    src: "/examples/app-icons/app-store.png",
  },
  {
    id: "apple-configurator",
    name: "Apple Configurator",
    src: "/examples/app-icons/apple-configurator.png",
  },
  {
    id: "apple-developer",
    name: "Apple Developer",
    src: "/examples/app-icons/apple-developer.png",
  },
  {
    id: "apple-remote-desktop",
    name: "Apple Remote Desktop",
    src: "/examples/app-icons/apple-remote-desktop.png",
  },
  {
    id: "audio-midi-setup",
    name: "Audio MIDI Setup",
    src: "/examples/app-icons/audio-midi-setup.png",
  },
  {
    id: "automator",
    name: "Automator",
    src: "/examples/app-icons/automator.png",
  },
  {
    id: "bluetooth-file-exchange",
    name: "Bluetooth File Exchange",
    src: "/examples/app-icons/bluetooth-file-exchange.png",
  },
  {
    id: "books",
    name: "Books",
    src: "/examples/app-icons/books.png",
  },
  {
    id: "calculator",
    name: "Calculator",
    src: "/examples/app-icons/calculator.png",
  },
  {
    id: "calendar",
    name: "Calendar",
    src: "/examples/app-icons/calendar.png",
  },
  {
    id: "chess",
    name: "Chess",
    src: "/examples/app-icons/chess.png",
  },
  {
    id: "clock",
    name: "Clock",
    src: "/examples/app-icons/clock.png",
  },
  {
    id: "colorsync-utility",
    name: "ColorSync Utility",
    src: "/examples/app-icons/colorsync-utility.png",
  },
  {
    id: "compressor-encode-media",
    name: "Compressor",
    src: "/examples/app-icons/compressor-encode-media.png",
  },
  {
    id: "console",
    name: "Console",
    src: "/examples/app-icons/console.png",
  },
  {
    id: "contacts",
    name: "Contacts",
    src: "/examples/app-icons/contacts.png",
  },
  {
    id: "dictionary",
    name: "Dictionary",
    src: "/examples/app-icons/dictionary.png",
  },
  {
    id: "digital-color-meter",
    name: "Digital Color Meter",
    src: "/examples/app-icons/digital-color-meter.png",
  },
  {
    id: "disk-utility",
    name: "Disk Utility",
    src: "/examples/app-icons/disk-utility.png",
  },
  {
    id: "facetime",
    name: "FaceTime",
    src: "/examples/app-icons/facetime.png",
  },
  {
    id: "final-cut-pro-create-video",
    name: "Final Cut Pro",
    src: "/examples/app-icons/final-cut-pro-create-video.png",
  },
  {
    id: "find-my",
    name: "Find My",
    src: "/examples/app-icons/find-my.png",
  },
  {
    id: "grapher",
    name: "Grapher",
    src: "/examples/app-icons/grapher.png",
  },
  {
    id: "imovie",
    name: "iMovie",
    src: "/examples/app-icons/imovie.png",
  },
  {
    id: "keynote-design-presentations",
    name: "Keynote",
    src: "/examples/app-icons/keynote-design-presentations.png",
  },
  {
    id: "logic-pro-make-music",
    name: "Logic Pro",
    src: "/examples/app-icons/logic-pro-make-music.png",
  },
  {
    id: "mainstage-perform-live",
    name: "MainStage",
    src: "/examples/app-icons/mainstage-perform-live.png",
  },
  {
    id: "mainstage",
    name: "Mainstage",
    src: "/examples/app-icons/mainstage.png",
  },
  {
    id: "migration-assistant",
    name: "Migration Assistant",
    src: "/examples/app-icons/migration-assistant.png",
  },
  {
    id: "motion-animate-effects",
    name: "Motion",
    src: "/examples/app-icons/motion-animate-effects.png",
  },
  {
    id: "numbers-make-spreadsheets",
    name: "Numbers",
    src: "/examples/app-icons/numbers-make-spreadsheets.png",
  },
  {
    id: "pages-create-documents",
    name: "Pages",
    src: "/examples/app-icons/pages-create-documents.png",
  },
  {
    id: "photos",
    name: "Photos",
    src: "/examples/app-icons/photos.png",
  },
  {
    id: "pixelmator-pro-edit-images",
    name: "Pixelmator Pro",
    src: "/examples/app-icons/pixelmator-pro-edit-images.png",
  },
  {
    id: "podcasts",
    name: "Podcasts",
    src: "/examples/app-icons/podcasts.png",
  },
  {
    id: "preview",
    name: "Preview",
    src: "/examples/app-icons/preview.png",
  },
  {
    id: "print-center",
    name: "Print Center",
    src: "/examples/app-icons/print-center.png",
  },
  {
    id: "quicktime",
    name: "QuickTime Player",
    src: "/examples/app-icons/quicktime.png",
  },
  {
    id: "reminders",
    name: "Reminders",
    src: "/examples/app-icons/reminders.png",
  },
  {
    id: "safari",
    name: "Safari",
    src: "/examples/app-icons/safari.png",
  },
  {
    id: "screen-sharing",
    name: "Screen Sharing",
    src: "/examples/app-icons/screen-sharing.png",
  },
  {
    id: "screenshot",
    name: "Screenshot",
    src: "/examples/app-icons/screenshot.png",
  },
  {
    id: "script-editor",
    name: "Script Editor",
    src: "/examples/app-icons/script-editor.png",
  },
  {
    id: "shortcuts",
    name: "Shortcuts",
    src: "/examples/app-icons/shortcuts.png",
  },
  {
    id: "siri",
    name: "Siri",
    src: "/examples/app-icons/siri.png",
  },
  {
    id: "stickies",
    name: "Stickies",
    src: "/examples/app-icons/stickies.png",
  },
  {
    id: "stocks",
    name: "Stocks",
    src: "/examples/app-icons/stocks.png",
  },
  {
    id: "system-information",
    name: "System Information",
    src: "/examples/app-icons/system-information.png",
  },
  {
    id: "system-settings",
    name: "System Settings",
    src: "/examples/app-icons/system-settings.png",
  },
  {
    id: "terminal",
    name: "Terminal",
    src: "/examples/app-icons/terminal.png",
  },
  {
    id: "testflight",
    name: "TestFlight",
    src: "/examples/app-icons/testflight.png",
  },
  {
    id: "textedit",
    name: "TextEdit",
    src: "/examples/app-icons/textedit.png",
  },
  {
    id: "time-machine",
    name: "Time Machine",
    src: "/examples/app-icons/time-machine.png",
  },
  {
    id: "tips",
    name: "Tips",
    src: "/examples/app-icons/tips.png",
  },
  {
    id: "voice-memos",
    name: "Voice Memos",
    src: "/examples/app-icons/voice-memos.png",
  },
  {
    id: "voiceover-utility",
    name: "VoiceOver Utility",
    src: "/examples/app-icons/voiceover-utility.png",
  },
  {
    id: "weather",
    name: "Weather",
    src: "/examples/app-icons/weather.png",
  },
];

export const appIconById = (id: string): AppIcon | undefined =>
  appIcons.find((icon) => icon.id === id);

/** The dock cast: recognisable, and in the order macOS ships them. */
export const dockIcons: AppIcon[] = [
  "safari",
  "photos",
  "podcasts",
  "calendar",
  "contacts",
  "reminders",
  "facetime",
  "app-store",
  "system-settings",
]
  .map((id) => appIconById(id))
  .filter((icon): icon is AppIcon => icon !== undefined);
