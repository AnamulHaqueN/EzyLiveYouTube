import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Stream from '#models/stream'

export default class User extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare googleId: string

  @column()
  declare email: string

  @column()
  declare name: string

  @column()
  declare avatarUrl: string | null

  @column()
  declare googleAccessToken: string

  @column()
  declare googleRefreshToken: string | null

  @column.dateTime()
  declare googleTokenExpiry: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => Stream)
  declare streams: HasMany<typeof Stream>
}
