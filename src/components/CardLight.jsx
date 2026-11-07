// The specular pool inside a pane. It exists as an element instead of a
// pseudo-element because cursor-light.js positions it with a transform, and a
// transform is the one write that stays off the style/layout path. Its
// geometry, colour and fade live in base.css; this component only puts the
// element in the tree, first, so it paints under the pane's content.
export default function CardLight() {
  return <span className="card-light" aria-hidden="true" />;
}
