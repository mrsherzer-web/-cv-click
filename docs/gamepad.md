# שלט משחק (Xbox, PlayStation)

The game reads a game controller through the browser's Gamepad API (`src/input/gamepad.js`), in the web page, in
the offline HTML file and in the Windows application alike. Nothing is installed: the pad is plugged in (USB) or
paired (Bluetooth) with the computer, and one press of any of its buttons lets the page see it. The keyboard, the
mouse and the touch buttons keep working beside it.

## The setting

Start screen and pause menu: **שליטה** with three choices: מקלדת ועכבר, שלט Xbox, שלט PlayStation. The choice is
which names the screen shows (the how-to on the start screen and the small tag on every button of the game): the
keyboard's keys, Xbox letters or PlayStation shapes. It is saved with the other settings. A pad that connects
before anything was chosen picks its own kind by its name; once a choice was made it stays. Any pad works with
any choice: the choice changes the names, never which buttons act.

## Buttons

| Xbox | PlayStation | on foot | in the car |
|---|---|---|---|
| left stick | left stick | walk | steer |
| right stick | right stick | look | look |
| A | ✕ | the action button; held: run | the action button |
| B | ○ | dodge | |
| X | □ | punch; with a paintball marker: reload | handbrake |
| Y | △ | heavy punch (chapter 9) | get out |
| LB | L1 | shove (chapter 9) | |
| RB | R1 | the special attack (last fight) | handbrake |
| LT | L2 | block (held); with a marker: mark | brake and reverse |
| RT | R2 | punch; with a marker: fire | gas |
| left stick press | L3 | run on and off | |
| Menu | Options | pause | pause |
| View | Share | answer a call, or open the phone | the same |
| d-pad up / right | | the order to the team / | the car radio |

In a menu (start screen, pause, phone, garage, a question, the keypad, the hack, the ending) the left stick or
the d-pad moves a highlight between the buttons on the screen, A / ✕ presses, B / ○ goes back where the menu has
a way back. In the characters room of the computer version B / ○ returns to the game (the room itself is turned
with the mouse).

A pad that disconnects in the middle of the game pauses it.

## Checked, and not

`node tests/gamepad.test.mjs` (after `npm run build`) plays with a pad the test hands to the browser (there is no
real controller on the build machine): finding the pad, both kinds, the setting and its saving, the menus, the
sticks, every button, the triggers in the car, the keyboard beside the pad, pause, and the pad leaving.
Not checked: a real Xbox or PlayStation controller in a real hand, on Windows or anywhere else; a browser that
reports a pad in a layout other than the standard one (Firefox with some pads) may have its buttons in other
places.
