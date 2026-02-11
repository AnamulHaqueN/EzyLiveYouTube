import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table.string('google_id').notNullable().unique()
      table.string('email').notNullable().unique()
      table.string('name').notNullable()
      table.string('avatar_url').nullable()
      table.text('google_access_token').notNullable()
      table.text('google_refresh_token').nullable()
      table.timestamp('google_token_expiry').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
