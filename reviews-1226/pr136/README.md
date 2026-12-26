Bundle harness.tsx next to the share-slider.tsx of dev, b83477c and 39a0ada with
`esbuild --bundle --jsx=automatic` as dev.js, old.js, 136.js, each with a one-line .html,
then run `node browser.cjs` from that folder.
