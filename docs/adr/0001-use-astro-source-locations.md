# Use Astro's own source locations

For `.astro` elements, Kapi UI reads the file and position that Astro already records on each element in dev, instead of adding its own marking step. This is much less code to maintain. The cost is that it only works while `devToolbar.enabled` is on in the Astro config (Kapi warns when it is off), and it depends on attributes Astro could change in a later version.
