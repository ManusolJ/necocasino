import type { DiscordUser } from '@models/discord-user';
import type { GuildSummary } from '@models/guild-summary';

export interface Me {
  user: DiscordUser;
  guild: GuildSummary;
  admin: boolean;
}
