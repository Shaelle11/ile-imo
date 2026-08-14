import dotenv from 'dotenv'
dotenv.config()
import { embedText } from './lib/embed.js'

const vector = await embedText("Just testing")
console.log("Vector length:", vector.length)