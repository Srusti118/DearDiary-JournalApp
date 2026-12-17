import dns from 'dns'
import mongoose from 'mongoose'

const connectWithTimeout = () =>
  mongoose.connect(process.env.MONGODB_URI, {
    family: 4, // Force IPv4
    serverSelectionTimeoutMS: 10000,
  })

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MongoDB connection failed: MONGODB_URI is not set')
    process.exit(1)
  }

  try {
    await connectWithTimeout()
    console.log('✅ MongoDB connected successfully!')
  } catch (error) {
    // Retry once with public DNS only if SRV lookup failed on the default resolver
    if (error.message?.includes('querySrv')) {
      try {
        dns.setServers(['8.8.8.8', '8.8.4.4'])
        await connectWithTimeout()
        console.log('✅ MongoDB connected successfully (via fallback DNS)!')
        return
      } catch (fallbackError) {
        console.error('❌ MongoDB connection failed:', fallbackError.message)
        console.error(
          'ℹ️ Verify MONGODB_URI in Render env vars (cluster hostname may be deleted, paused, or mistyped; standard non-SRV mongodb:// URI also avoids querySrv).'
        )
        process.exit(1)
      }
    }

    console.error('❌ MongoDB connection failed:', error.message)
    process.exit(1)
  }
}

export { connectDB }
export default connectDB
