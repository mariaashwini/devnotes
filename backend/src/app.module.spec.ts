import { getOptionsToken, ThrottlerModule } from '@nestjs/throttler';
import { AppModule } from './app.module.js';

type ImportedModule = {
  module?: unknown;
  providers?: { provide?: unknown; useValue?: unknown }[];
};

/** The options AppModule passes to ThrottlerModule.forRoot(). */
function globalThrottlerOptions(): unknown {
  // @Module({ imports: [...] }) keeps its imports as metadata on the class.
  const imports = Reflect.getMetadata('imports', AppModule) as ImportedModule[];
  const throttler = imports.find((imported) => imported.module === ThrottlerModule);
  // forRoot() stores its options in a provider under getOptionsToken().
  const optionsProvider = throttler?.providers?.find(
    (provider) => provider.provide === getOptionsToken(),
  );
  return optionsProvider?.useValue;
}

describe('AppModule', () => {
  it('NFR-3: the global throttler allows 100 requests per 60 seconds per client', () => {
    expect(globalThrottlerOptions()).toEqual([
      { name: 'default', ttl: 60_000, limit: 100 },
    ]);
  });
});
