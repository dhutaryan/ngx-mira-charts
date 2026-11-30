import { type NgDocApi } from '@ng-doc/core'

// Only what the package exports: ng-doc follows the re-exports of the public
// API, and leaves out whatever is marked @internal.
const Api: NgDocApi = {
  title: 'API Reference',
  order: 7,
  scopes: [
    {
      name: 'ngx-mira-charts',
      route: 'ngx-mira-charts',
      include: 'projects/ngx-mira-charts/src/public-api.ts',
    },
  ],
}

export default Api
