import express from 'express'
import cors from 'cors'
import 'dotenv/config'
// import { MongoClient, ObjectId } from 'mongodb';
// import Stripe from 'stripe';

const app = express();
const port = process.env.PORT || 5000;
// export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

app.use(express.json())
app.use(cors())

app.get('/', (req, res) => {
  res.send('shoprent is runnig')
})


app.listen(port, () => {
  console.log(`shoprant is running on port ${port}`)
})