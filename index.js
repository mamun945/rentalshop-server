import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { MongoClient, ObjectId } from 'mongodb';
import Stripe from 'stripe';

const app = express();
const port = process.env.PORT || 5000;
 const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

app.use(express.json())
app.use(cors())


const client = new MongoClient(process.env.BETTER_AUTH_MONGODB_URI);

async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

const connectedClient = await connectToMongoDB();
const database = connectedClient.db('shopRant');
const users = database.collection('user');
const addEquipements = database.collection('equipments')
const favorites = database.collection('favorit')
const payment = database.collection('payment')

app.get('/', (req, res) => {
  res.send('shoprent is runnig')
})

app.get('/users', async (req, res) => {
  const result = await users.find().toArray();
  res.send(result);
})

//  owner equipement add api 
app.post('/add-equipments', async (req, res) => {
  const equipments = req.body;
  const result = await addEquipements.insertOne(equipments);
  res.send(result);
})

//owner  user id diye user make equipment gula ber kora 
app.get('/add-equipments/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await addEquipements
      .find({ userId: id })
      .toArray();

    res.send(result);
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to get equipment",
    });
  }
});

//owner details page jonno _id diye akta ber kora 
app.get('/equipment/:id', async (req, res) => {
  try {
    const id = req.params.id;

    const result = await addEquipements.findOne({
      _id: new ObjectId(id),
    });

    if (!result) {
      return res.status(404).send({
        success: false,
        message: "Equipment not found",
      });
    }

    res.send(result);
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Failed to get equipment",
    });
  }
});


//owner _id diye data update 
app.patch("/add-equipments/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    console.log(updatedData);
    const result = await addEquipements.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: updatedData,
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        message: "Equipment not found",
      });
    }

    res.send({
      success: true,
      message: "Equipment updated successfully",
    });
  } catch (error) {
    res.status(500).send({
      message: "Failed to update equipment",
    });
  }
});


//owner _id diye data delete 
app.delete("/add-equipments/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid equipment ID!",
      });
    }

    // Delete Equipment
    const result = await addEquipements.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Equipment not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Equipment deleted successfully!",
    });

  } catch (error) {
    console.error("Delete Equipment Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to delete equipment!",
    });
  }
});

//owner myEquipmentRentals
app.get('/myequipmentrentals/:ownerId', async (req, res) => {
  try {
    const { ownerId } = req.params;
    console.log('ownerId', ownerId)
    const result = await payment.find({ ownerId }).toArray();

    res.send(result);
  } catch (error) {
    res.status(500).send({
      message: "Failed to get equipment rentals",
    });
  }
});

//profile update 
app.patch("/users/:id/profile", async (req, res) => {
  try {
    const { id } = req.params;
    const { userName, userImage } = req.body;
    if (!userName || !userName.trim()) {
      return res.status(400).send({
        success: false,
        message: "Name is required!",
      });
    }

    const updatedData = {
      name: userName.trim(),
      image: userImage?.trim() || "",
      updatedAt: new Date(),
    };

    // Better Auth user ID অনুযায়ী update
    const query = { _id: new ObjectId(id) };

    const result = await users.updateOne(
      query,
      { $set: updatedData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "Profile updated successfully!",
    });

  } catch (error) {
    console.error("Profile Update Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to update profile!",
    });
  }
});


//admin modde users role change api
app.patch("/users/:id/role", async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const allowedRoles = ["customer", "owner", "admin"];

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid user ID!",
      });
    }

    if (!allowedRoles.includes(role)) {
      return res.status(400).send({
        success: false,
        message: "Invalid role!",
      });
    }

    const result = await users.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          role,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "User role updated successfully!",
    });

  } catch (error) {
    console.error("Role Update Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to update user role!",
    });
  }
});

//admin modde user delete api 
app.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid user ID!",
      });
    }

    const result = await users.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "User not found!",
      });
    }

    res.status(200).send({
      success: true,
      message: "User deleted successfully!",
    });

  } catch (error) {
    console.error("User Delete Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to delete user!",
    });
  }
});

//admin modde all equipment api
app.get('/equipments', async (req, res) => {
  const result = await addEquipements.find().toArray();
  res.send(result);
})


//home 6ta product nite chai
app.get('/equipments-six', async (req, res) => {
  const result = await addEquipements
    .find()
    .limit(6)
    .toArray();

  res.send(result);
});


//home recent added equipments
app.get('/recent-equipments', async (req, res) => {
  const result = await addEquipements
    .find({ status: 'approved' })
    .sort({ createdAt: -1 })
    .limit(6)
    .toArray();

  res.send(result);
});

//admin equipment stutas change api
app.patch("/equipments/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate ID
    if (!ObjectId.isValid(id)) {
      return {
        success: false,
        message: "Invalid equipment ID",
      };
    }

    // Validate status
    const allowedStatus = ["pending", "approved", "rejected"];

    if (!allowedStatus.includes(status)) {
      return {
        success: false,
        message: "Invalid equipment status",
      };
    }

    const result = await addEquipements.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: status,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return {
        success: false,
        message: "Equipment not found",
      };
    }

    return {
      success: true,
      message: "Equipment status updated successfully",
    };

  } catch (error) {
    console.error("Equipment Status Update Error:", error);

    return {
      success: false,
      message: "Failed to update equipment status",
    };
  }
});

//admin payment kora user sob
app.get("/rentals", async (req, res) => {
  try {
    const result = await payment.find().toArray();

    res.status(200).json({
      success: true,
      message: "Rentals fetched successfully",
      data: result,
    });

  } catch (error) {
    console.error("Get Rentals Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch rentals",
    });
  }
});

//admin booking status change
app.patch("/rentals/:id/booking-status", async (req, res) => {
  try {
    const { id } = req.params;
    const { bookingStatus } = req.body;

    const allowedStatus = ["Pending", "Approved", "Rejected"];

    if (!allowedStatus.includes(bookingStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status",
      });
    }

    const result = await payment.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          bookingStatus,
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Rental booking not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Booking status updated successfully",
    });
  } catch (error) {
    console.error("Booking Status Update Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update booking status",
    });
  }
});



//customer favorit api 
app.post("/favorite/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Get user ID from request body
    const { userId } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid equipment ID",
      });
    }

    if (!userId) {
      return res.status(400).send({
        success: false,
        message: "User ID is required",
      });
    }

    // Check equipment
    const equipment = await addEquipements.findOne({
      _id: new ObjectId(id),
    });

    if (!equipment) {
      return res.status(404).send({
        success: false,
        message: "Equipment not found",
      });
    }

    // Check existing favorite
    const existingFavorite = await favorites.findOne({
      equipmentId: id,
      userId: userId,
    });

    if (existingFavorite) {
      return res.status(409).send({
        success: false,
        message: "Already added to favorites",
      });
    }

    // Insert favorite
    const result = await favorites.insertOne({
      equipmentId: id,
      userId: userId,
      equipmentData: equipment,
      createdAt: new Date(),
    });

    res.status(201).send({
      success: true,
      message: "Equipment added to favorites",
      result,
    });

  } catch (error) {
    console.error("Favorite Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to add favorite equipment",
    });
  }
});

//customer user id diye favorit quipment get
app.get("/favorites/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    console.log('favorites', userId)
    const result = await favorites
      .find({ userId: userId })
      .toArray();

    res.send(result);
  } catch (error) {
    console.error("Get Favorites Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to get favorite equipment",
    });
  }
});

//customer _id diye favorite theke remove
app.delete("/favorites/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid favorite ID",
      });
    }

    const result = await favorites.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Favorite equipment not found",
      });
    }

    res.send({
      success: true,
      message: "Favorite removed successfully",
    });
  } catch (error) {
    console.error("Delete Favorite Error:", error);

    res.status(500).send({
      success: false,
      message: "Failed to delete favorite",
    });
  }
});

//customer payment api 
app.post("/create-checkout-session", async (req, res) => {
  try {
    const payload = req.body;

    // 1. Validate required information
    if (
      !payload.equipmentId ||
      !ObjectId.isValid(payload.equipmentId) ||
      !payload.userId ||
      !payload.userName ||
      !payload.userEmail ||
      !payload.startDate ||
      !payload.endDate ||
      !payload.contactNumber ||
      !payload.deliveryAddress ||
      !payload.ownerEmail||
      !payload.userEmail
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required booking information.",
      });
    }

    const quantity = Number(payload.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid equipment quantity.",
      });
    }

    // 2. Validate dates
    const startDate = new Date(`${payload.startDate}T00:00:00Z`);
    const endDate = new Date(`${payload.endDate}T00:00:00Z`);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental dates.",
      });
    }

    // 3. Find equipment
    const equipment = await addEquipements.findOne({
      _id: new ObjectId(payload.equipmentId),
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: "Equipment not found.",
      });
    }

    if (quantity > Number(equipment.availableQuantity)) {
      return res.status(400).json({
        success: false,
        message: "Not enough equipment available.",
      });
    }

    // 4. Calculate rental duration
    const days =
      Math.floor(
        (endDate.getTime() - startDate.getTime()) /
        (1000 * 60 * 60 * 24)
      ) + 1;

    let duration = days;
    const rentalType = equipment.rentalType?.toLowerCase();

    if (rentalType === "weekly") {
      duration = Math.ceil(days / 7);
    } else if (rentalType === "monthly") {
      duration = Math.ceil(days / 30);
    }

    // 5. Calculate total price on backend
    const rentalPrice = Number(equipment.rentalPrice);

    if (!Number.isFinite(rentalPrice) || rentalPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid equipment rental price.",
      });
    }

    const totalPrice = rentalPrice * duration * quantity;

    // Stripe BDT amount is sent in paisa
    const amountInPaisa = Math.round(totalPrice * 100);

    if (
      !Number.isSafeInteger(amountInPaisa) ||
      amountInPaisa < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount.",
      });
    }

    // 6. Save booking
    // 6. Save booking
    const booking = {
      equipmentId: equipment._id,
      equipmentName: equipment.equipmentName,
      equipmentImage: equipment.equipmentImage || "",

      ownerId: equipment.userId || equipment.ownerId || "",

      userId: payload.userId,
      userName: payload.userName, // Added
      ownerName:payload.ownerName,
      ownerEmail:payload.ownerEmail,
      userEmail: payload.userEmail,

      startDate: payload.startDate,
      endDate: payload.endDate,
      duration,
      quantity,

      contactNumber: payload.contactNumber,
      deliveryAddress: payload.deliveryAddress,
      notes: payload.notes || "",

      rentalPrice,
      rentalType: equipment.rentalType,
      totalPrice,

      paymentStatus: "Paid",
      bookingStatus: "Pending",
      createdAt: new Date(),
    };

    const bookingPayment = await payment.insertOne(booking);

    // 7. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: equipment.equipmentName,
              description: `${duration} ${equipment.rentalType} unit(s) x ${quantity} equipment`,
            },
            unit_amount: amountInPaisa,
          },
          quantity: 1,
        },
      ],

      mode: "payment",

      success_url: `${process.env.CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${process.env.CLIENT_URL}/cancel`,

      metadata: {
        bookingPaymentId: bookingPayment.insertedId.toString(),
        userId: payload.userId,
      },
    });

    // 8. Save Stripe session ID
    await payment.updateOne(
      { _id: bookingPayment.insertedId },
      {
        $set: {
          stripeSessionId: session.id,
        },
      }
    );

    // 9. Send checkout URL
    return res.status(200).json({
      success: true,
      message: "Checkout session created successfully.",
      url: session.url,
    });

  } catch (error) {
    console.error("Stripe Checkout Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create checkout session.",
    });
  }
});


//payment theke userId diye data ber koreci
app.get("/rentals/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await payment.find({ userId }).toArray();

    res.status(200).json({
      success: true,
      message: "Rentals fetched successfully",
      data: result,
    });

  } catch (error) {
    console.error("Get Rentals Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch rentals",
    });
  }
});




app.listen(port, () => {
  console.log(`shoprant is running on port ${port}`)
})