# Film wordmarks

The titles of the films, as the badges on the front page and the map show them (`pages/ui.js`). One SVG file per film: the outline of the
title's letters as a single shape, without colour. `node tools/film-logos.mjs` writes them into `pages/film-logos.js`, which the pages load.

616 is an unofficial fan project. **The titles are trademarks of Marvel, The Walt Disney Company and, for the Spider-Man films, Sony
Pictures.** They are here only to say which film an event is from. Nobody at those companies has approved, licensed or endorsed this site,
and none of these files is an official download.

## Terms

No studio has given permission. Every file rests on one ground: Wikimedia Commons lists its source as public domain because it is only
letters and simple shapes, below the threshold of originality in United States law
([PD-textlogo](https://commons.wikimedia.org/wiki/Template:PD-textlogo)). That is the judgment of Commons editors, not a ruling. Other
countries can draw the line lower, and it says nothing about trademarks.

A film has a wordmark here only if, on 2026-12-30, its source on Commons

1. carried the PD-textlogo tag. A Creative Commons licence, or CC0, given by an uploader who does not own the title does not count;
2. had no deletion request open;
3. could be brought down to the plain outline of its letters and still be the film's title.

To take one out, delete the SVG, remove `logo` from the film in `pages/data.js` and run the tool: the badge goes back to plain lettering.

## What was changed

The Marvel and Marvel Studios marks above the titles are left out, as are colour, metal, stone, glow and depth. Shapes are only scaled, by the
same amount both ways. "Traced" means that the source is a bitmap and its outline was drawn from it with potrace.

| File | Film | Source on Wikimedia Commons | Where Commons says it is from | Made here |
| --- | --- | --- | --- | --- |
| `captain-america-the-first-avenger.svg` | Captain America: The First Avenger | [Captain America The First Avenger 2011 Movie Logo.svg](https://commons.wikimedia.org/wiki/File:Captain_America_The_First_Avenger_2011_Movie_Logo.svg) | Redrawn by the uploader, Shyamal | Outline as it is |
| `iron-man.svg` | Iron Man | [Iron Man - 2008 movie logo.svg](https://commons.wikimedia.org/wiki/File:Iron_Man_-_2008_movie_logo.svg) | Redrawn by the uploader, Versedi | Outline as it is |
| `iron-man-2.svg` | Iron Man 2 | [Marvel Studios' Iron Man 2 Logo.png](https://commons.wikimedia.org/wiki/File:Marvel_Studios%27_Iron_Man_2_Logo.png) | Disney+ | Traced |
| `the-incredible-hulk.svg` | The Incredible Hulk | [Marvel Studios' The Incredible Hulk Logo.png](https://commons.wikimedia.org/wiki/File:Marvel_Studios%27_The_Incredible_Hulk_Logo.png) | Disney+ | Traced. "The Incredible" is cut out of the large letters and solid between them |
| `the-avengers.svg` | Marvel's The Avengers | [The Avengers Logo Black.svg](https://commons.wikimedia.org/wiki/File:The_Avengers_Logo_Black.svg) | Press kit of the film | Outline as it is |
| `iron-man-3.svg` | Iron Man 3 | [Iron Man 3 - 2013 movie logo.svg](https://commons.wikimedia.org/wiki/File:Iron_Man_3_-_2013_movie_logo.svg) | Redrawn by the uploader, Versedi | Outline as it is |
| `thor-the-dark-world.svg` | Thor: The Dark World | [Thor The Dark World Logo.svg](https://commons.wikimedia.org/wiki/File:Thor_The_Dark_World_Logo.svg) | Production notes of the film (PDF) | Outline as it is |
| `captain-america-the-winter-soldier.svg` | Captain America: The Winter Soldier | [Captain America The Winter Soldier logo.png](https://commons.wikimedia.org/wiki/File:Captain_America_The_Winter_Soldier_logo.png) | A clip-art site, ya-webdesign.com | Traced |
| `ant-man.svg` | Ant-Man | [Marvel Studios' Ant-Man.png](https://commons.wikimedia.org/wiki/File:Marvel_Studios%27_Ant-Man.png) | Disney+ | Traced |
| `thor-ragnarok.svg` | Thor: Ragnarok | [Thor Ragnarok Logo Black.svg](https://commons.wikimedia.org/wiki/File:Thor_Ragnarok_Logo_Black.svg) | Production notes, wdsmediafile.com (PDF) | Outline as it is |
| `ant-man-and-the-wasp.svg` | Ant-Man and the Wasp | [Ant-Man and the Wasp Logo Black.svg](https://commons.wikimedia.org/wiki/File:Ant-Man_and_the_Wasp_Logo_Black.svg) | Disney press site, wdsmediafile.com | Outline as it is |
| `avengers-infinity-war.svg` | Avengers: Infinity War | [Avengers-infinity-war-logo.svg](https://commons.wikimedia.org/wiki/File:Avengers-infinity-war-logo.svg) | Not said (uploader Jroberti91) | Traced from the bitmap inside the SVG |
| `avengers-endgame.svg` | Avengers: Endgame | [Avengers Endgame Logo Black.svg](https://commons.wikimedia.org/wiki/File:Avengers_Endgame_Logo_Black.svg) | Disney press site, wdsmediafile.com | Outline as it is |
| `shang-chi-and-the-legend-of-the-ten-rings.svg` | Shang-Chi and the Legend of the Ten Rings | [Shang-chi logo.jpg](https://commons.wikimedia.org/wiki/File:Shang-chi_logo.jpg) | Marvel Studios, in a Deadline article | Traced, without the rings behind it |
| `doctor-strange-in-the-multiverse-of-madness.svg` | Doctor Strange in the Multiverse of Madness | [Multiverse Of Madness Logo.svg](https://commons.wikimedia.org/wiki/File:Multiverse_Of_Madness_Logo.svg) | freelogovectors.net | Outline as it is |
| `thunderbolts.svg` | Thunderbolts\* | [Thunderbolts\* logo.png](https://commons.wikimedia.org/wiki/File:Thunderbolts%2A_logo.png) | marvel.com | Traced |
| `spider-man-brand-new-day.svg` | Spider-Man: Brand New Day | [Spider-Man Brand New Day Logo.svg](https://commons.wikimedia.org/wiki/File:Spider-Man_Brand_New_Day_Logo.svg) | marvel.com | Front of the letters only, without their depth |
| `avengers-doomsday.svg` | Avengers: Doomsday | [Avengers Doomsday logo.png](https://commons.wikimedia.org/wiki/File:Avengers_Doomsday_logo.png) | Marvel Studios | Traced |

Iron Man, Iron Man 3 and Captain America: The First Avenger are redrawings by Commons users, not studio files. They have not been held against
official art; a redrawing of Iron Man 2 by the same user as the other two proved heavier and tighter than the title on Disney+, so it is not used.

## Films in plain lettering

These have no wordmark: no file met all three conditions. Their badges give the name in Jost, which copies no title.

| Film | Why |
| --- | --- |
| Avengers: Age of Ultron | One file is CC BY-SA from an uploader who does not own the title; the other has a deletion request open |
| Captain America: Civil War | The tagged file is textured artwork, one title laid over another: its outline alone is not the title. The other is CC BY-SA from an uploader |
| Doctor Strange | CC BY-SA from uploaders only. The tagged file is the Sanctum's window, not the title |
| Spider-Man: Homecoming, Far From Home and No Way Home | CC BY-SA from uploaders only |
| The Falcon and the Winter Soldier | CC BY-SA from an uploader only |
| Eternals | The tagged file is a small textured bitmap, too coarse for a true outline. The other is CC BY-SA from an uploader |
| Hawkeye | CC BY-SA from an uploader only |
| Daredevil: Born Again | CC BY-SA from an uploader only |
| Captain America: Brave New World | CC0 from an uploader who does not own the title |
