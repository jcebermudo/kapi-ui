# Kapi UI

Kapi UI lets a person point at something on their running app, describe a change, and hand a coding agent the context to make it.

## Language

**Element**:
A single rendered thing on the page that a person can point at.
_Avoid_: Node, component

**Source location**:
The file and position in the user's code that produced an Element.
_Avoid_: Trace, annotation, source mark

**Integration**:
The package entry point that adds Kapi UI to one kind of app, such as Nuxt or Astro.
_Avoid_: Adapter, module, plugin
