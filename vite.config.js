export default ({command,isPreview}) => command === 'build' || isPreview
  ? { base: '/gaussian-splatting-lab/' }
  : {}
