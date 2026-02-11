import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'streams'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table
        .integer('user_id')
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('title').notNullable()
      table.text('description').nullable()
      table.string('youtube_broadcast_id').nullable()
      table.string('youtube_stream_id').nullable()
      table.string('rtmp_url').nullable()
      table.string('stream_key').nullable()
      table
        .enum('status', ['created', 'ready', 'testing', 'live', 'complete', 'error'])
        .defaultTo('created')
      table.string('youtube_video_url').nullable()
      table.timestamp('started_at').nullable()
      table.timestamp('ended_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
