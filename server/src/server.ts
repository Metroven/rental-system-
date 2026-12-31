import { app } from './app';
import { env } from './config/env';

app.listen(env.PORT, () => {
  console.log(`Dalali Rentals API running on http://localhost:${env.PORT}`);
});
