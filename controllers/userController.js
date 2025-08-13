import User from '../models/User.js';
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('name email phone address image');
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json(user);
  } catch (error) {
    console.error('❌ Error fetching user profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.phone = req.body.phone || user.phone;
    user.address = req.body.address || user.address;
    if (req.file) {
      user.image = req.file.path.replace(/\\/g, '/'); 
    }

    const updatedUser = await user.save();

    res.json({
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      address: updatedUser.address,
      image: updatedUser.image
    });
  } catch (error) {
    console.error('❌ Error updating user profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
