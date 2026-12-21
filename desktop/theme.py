"""Local artwork and ttk styles for the offline app."""

from pathlib import Path
import tkinter as tk
from tkinter import font, ttk


ART = Path(__file__).resolve().parent / "art"
NIGHT = "#070f1e"
SURFACE = "#101e32"
FIELD = "#091628"
EDGE = "#354b66"
WHITE = "#f8f6f2"
MUTED = "#bdcde0"
AQUA = "#65ecda"
GOLD = "#ffca72"


class Fonts:
    """Respect Tk scaling while leaving room for the report on small screens."""

    def __init__(self, window):
        self.preferred = round(window.winfo_fpixels("10p"))
        self.normal = font.Font(root=window, font="TkDefaultFont")
        self.bold = font.Font(root=window, font="TkDefaultFont")
        self.bold.configure(weight="bold")
        self.fixed = font.Font(root=window, font="TkFixedFont")
        if window.tk.call("tk", "windowingsystem") == "win32":
            self.fixed.configure(family="Consolas")
        self.size = None

    def fit(self, width, height):
        size = max(13, min(self.preferred, width // 56, height // 46))
        if self.size != size:
            self.size = size
            for face in (self.normal, self.bold, self.fixed):
                face.configure(size=-size)


def apply_theme(window, fonts):
    style = ttk.Style(window)
    style.theme_use("clam")
    normal, bold = fonts.normal, fonts.bold
    window.configure(background=NIGHT)
    for option, value in (("background", FIELD), ("foreground", WHITE),
                          ("selectBackground", AQUA), ("selectForeground", NIGHT), ("font", normal)):
        window.option_add("*TCombobox*Listbox." + option, value)
    window.option_add("*TCombobox.font", normal)
    window.option_add("*TEntry.font", normal)
    style.configure(".", font=normal, background=SURFACE, foreground=WHITE, bordercolor=EDGE,
                    lightcolor=SURFACE, darkcolor=SURFACE, focuscolor=AQUA,
                    selectbackground=AQUA, selectforeground=NIGHT, arrowcolor=WHITE)
    style.configure("Header.TFrame", background=NIGHT)
    style.configure("Header.TLabel", background=NIGHT, foreground=MUTED, font=bold)
    style.configure("Caption.TLabel", foreground=MUTED)
    style.configure("Status.TLabel", font=bold, foreground=AQUA)
    style.configure("TLabelframe.Label", foreground=GOLD, font=bold)
    style.configure("TNotebook", background=SURFACE, tabmargins=0)
    style.configure("TNotebook.Tab", padding=(15, 6), font=bold, foreground=MUTED, background=FIELD)
    style.map("TNotebook.Tab", padding=[("selected", (15, 6))], expand=[("selected", (0, 0, 0, 0))],
              foreground=[("disabled", "#8396ac"), ("selected", AQUA), ("active", WHITE)],
              background=[("selected", "#153645"), ("active", "#213754")],
              lightcolor=[("selected", AQUA)], bordercolor=[("selected", AQUA)])
    style.configure("TCheckbutton", padding=1, indicatorbackground=FIELD, indicatorforeground=NIGHT,
                    indicatorcolor=FIELD, indicatormargin=(1, 2, 7, 2))
    style.map("TCheckbutton", background=[("active", "#1a3049")],
              foreground=[("disabled", "#99adc2"), ("selected", AQUA), ("active", WHITE)],
              indicatorbackground=[("selected", AQUA), ("active", MUTED)],
              indicatorcolor=[("selected", AQUA), ("active", MUTED)])
    for name in ("TCombobox", "TEntry"):
        style.configure(name, padding=5, fieldbackground=FIELD, insertcolor=WHITE)
        style.map(name, fieldbackground=[("disabled", "#15273e"), ("readonly", FIELD)],
                  bordercolor=[("focus", AQUA), ("active", "#6285a5")],
                  foreground=[("disabled", "#9eb2c9"), ("readonly", WHITE)],
                  background=[("active", "#22415b"), ("readonly", FIELD)])
    style.configure("Vertical.TScrollbar", troughcolor=FIELD, background=EDGE, arrowsize=13)
    style.map("Vertical.TScrollbar", background=[("active", "#496383")])
    for name, bg, fg, hover in (("TButton", "#203654", WHITE, "#304a69"),
                                ("Gold.TButton", GOLD, NIGHT, "#ffdc96")):
        style.configure(name, font=bold, padding=(12, 5), background=bg, foreground=fg,
                        bordercolor=bg, lightcolor=bg, darkcolor=bg, focuscolor=fg)
        colors = [("disabled", "#1b2b42"), ("pressed", "#69dece"), ("active", hover)]
        style.map(name, background=colors, darkcolor=colors, lightcolor=colors, bordercolor=colors,
                  foreground=[("disabled", "#9cb0c6"), ("pressed", NIGHT)])


def picture(window, name):
    try:
        return tk.PhotoImage(master=window, file=str(ART / (name + ".png")))
    except tk.TclError:
        # Keep recovery available even with an incomplete copy or an older Tk.
        return None


class Banner:
    def __init__(self, window):
        if window.tk.call("tk", "windowingsystem") == "win32":
            try:
                window.iconbitmap(default=str(ART.parents[1] / "web/src/art/steam-client.ico"))
            except tk.TclError:
                self.set_icon(window)
        else:
            self.set_icon(window)

        self.canvas = tk.Canvas(window, height=178, background=NIGHT, highlightthickness=0)
        self.canvas.grid(row=0, column=0, sticky="ew")
        self.settings = ttk.Frame(self.canvas, style="Header.TFrame")
        self.scenes = [picture(window, "scene" + suffix) for suffix in ("", "-small")]
        self.titles = [picture(window, "title" + suffix) for suffix in ("", "-small")]
        self.ornament = picture(window, "ornament")
        self.compact = False
        self.canvas.bind("<Configure>", self.draw)
        self.settings.bind("<Configure>", self.draw)

    def set_icon(self, window):
        icon = picture(window, "icon")
        if icon:
            window.iconphoto(True, icon)

    def resize(self, compact):
        if self.compact != compact:
            self.compact = compact
            self.canvas.configure(height=136 if compact else 178)

    def draw(self, _event):
        c = self.canvas
        w, h = c.winfo_width(), c.winfo_height() - 12
        if h < 1:
            return
        c.delete("art")
        needed = max(124 if self.compact else 166, self.settings.winfo_reqheight() + 6)
        if h != needed:
            c.configure(height=needed + 12)
        right = w - 22 - self.settings.winfo_reqwidth()
        self.settings.place(x=right, y=h // 2, anchor="w")
        scene = self.scenes[self.compact]
        if scene:
            center = min(w // 2, right - scene.width() // 2)
            c.create_image(center, (h - scene.height()) // 2, image=scene, anchor="n", tags="art")
        title = self.titles[self.compact]
        if title:
            c.create_image(20, h // 2, image=title, anchor="w", tags="art")
        else:
            c.create_text(24, h // 2, text="TLC Recovery", fill=GOLD, font="TkHeadingFont",
                          anchor="w", tags="art")
        c.create_rectangle(0, h, w, h + 12, fill=SURFACE, outline="", tags="art")
        c.create_line(0, h, w, h, fill="#cf995a", tags="art")
        if self.ornament:
            c.create_image(w // 2, h, image=self.ornament, tags="art")
