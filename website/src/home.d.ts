declare module '@yida/home' {
  const homepage: typeof import('./views/PublicHome.astro').default;
  export default homepage;
}
