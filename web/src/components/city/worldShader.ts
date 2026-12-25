import { installInk } from "@/ink/language";
import { installBend } from "./bend";
import { grain } from "./Surfaces";

// Teaches every material in the game to draw in ink and to follow the bent city.
// Import this module before the first material compiles.
installInk(grain.value);
installBend();
