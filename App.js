import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  TextInput,
  Modal,
  Alert
} from 'react-native';
import { Accelerometer } from 'expo-sensors';
import Svg, { Rect, Line, Circle, Text as SvgText } from 'react-native-svg';

const { width } = Dimensions.get('window');

const App = () => {
  const [steps, setSteps] = useState(0);
  const [calories, setCalories] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [userWeight, setUserWeight] = useState('70');
  const [distance, setDistance] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [weeklyData, setWeeklyData] = useState([]);
  const [subscription, setSubscription] = useState(null);

  const lastMagnitude = useRef(10);
  const stepThreshold = 0.3;
  const cooldownCounter = useRef(0);

  // Initialize weekly data
  useEffect(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data = days.map((day, i) => ({
      day,
      steps: Math.floor(Math.random() * 5000 + 3000),
      calories: Math.floor(Math.random() * 200 + 150),
      isToday: i === 2
    }));
    setWeeklyData(data);
  }, []);

  useEffect(() => {
    if (isTracking) {
      _subscribe();
    } else {
      _unsubscribe();
    }
    return () => _unsubscribe();
  }, [isTracking]);

  const _subscribe = () => {
    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(accelerometerData => {
      const { x, y, z } = accelerometerData;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(magnitude - lastMagnitude.current);

      if (delta > stepThreshold && cooldownCounter.current === 0) {
        setSteps(prev => {
          const newSteps = prev + 1;
          const weight = parseFloat(userWeight) || 70;
          const caloriesPerStep = (weight / 70) * 0.04;
          
          setCalories(c => Math.round((c + caloriesPerStep) * 100) / 100);
          setDistance(d => Math.round((d + 0.000762) * 1000) / 1000);
          
          setWeeklyData(data => data.map(day => 
            day.isToday 
              ? { ...day, steps: newSteps, calories: Math.round(calories + caloriesPerStep) }
              : day
          ));
          
          return newSteps;
        });
        cooldownCounter.current = 10;
      }

      if (cooldownCounter.current > 0) {
        cooldownCounter.current--;
      }

      lastMagnitude.current = magnitude;
    });
    setSubscription(sub);
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const toggleTracking = () => {
    setIsTracking(!isTracking);
  };

  const resetToday = () => {
    Alert.alert(
      'Reset Data',
      'Are you sure you want to reset today\'s data?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setSteps(0);
            setCalories(0);
            setDistance(0);
            setWeeklyData(data => data.map(day => 
              day.isToday ? { ...day, steps: 0, calories: 0 } : day
            ));
          }
        }
      ]
    );
  };

  const goalSteps = 10000;
  const progressPercentage = Math.min((steps / goalSteps) * 100, 100);

  // Simple Bar Chart Component
  const BarChart = ({ data, dataKey, color }) => {
    const maxValue = Math.max(...data.map(d => d[dataKey]));
    const chartWidth = width - 80;
    const chartHeight = 180;
    const barWidth = chartWidth / data.length - 10;

    return (
      <Svg width={chartWidth + 40} height={chartHeight + 40}>
        {/* Grid lines */}
        {[0, 1, 2, 3, 4].map(i => (
          <Line
            key={i}
            x1="20"
            y1={10 + (i * chartHeight / 4)}
            x2={chartWidth + 20}
            y2={10 + (i * chartHeight / 4)}
            stroke="#e5e7eb"
            strokeDasharray="3,3"
          />
        ))}
        
        {/* Bars */}
        {data.map((item, index) => {
          const barHeight = (item[dataKey] / maxValue) * chartHeight;
          const x = 20 + index * (barWidth + 10);
          const y = 10 + chartHeight - barHeight;
          
          return (
            <React.Fragment key={index}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill={item.isToday ? '#4f46e5' : color}
                rx="4"
              />
              <SvgText
                x={x + barWidth / 2}
                y={chartHeight + 25}
                fontSize="12"
                fill="#6b7280"
                textAnchor="middle"
              >
                {item.day}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    );
  };

  // Simple Line Chart Component
  const LineChart = ({ data, dataKey, color }) => {
    const maxValue = Math.max(...data.map(d => d[dataKey]));
    const chartWidth = width - 80;
    const chartHeight = 180;
    const pointSpacing = chartWidth / (data.length - 1);

    const points = data.map((item, index) => {
      const x = 20 + index * pointSpacing;
      const y = 10 + chartHeight - (item[dataKey] / maxValue) * chartHeight;
      return { x, y, value: item[dataKey] };
    });

    return (
      <Svg width={chartWidth + 40} height={chartHeight + 40}>
        {/* Grid lines */}
        {[0, 1, 2, 3, 4].map(i => (
          <Line
            key={i}
            x1="20"
            y1={10 + (i * chartHeight / 4)}
            x2={chartWidth + 20}
            y2={10 + (i * chartHeight / 4)}
            stroke="#e5e7eb"
            strokeDasharray="3,3"
          />
        ))}
        
        {/* Line */}
        {points.map((point, index) => {
          if (index === 0) return null;
          const prevPoint = points[index - 1];
          return (
            <Line
              key={index}
              x1={prevPoint.x}
              y1={prevPoint.y}
              x2={point.x}
              y2={point.y}
              stroke={color}
              strokeWidth="3"
            />
          );
        })}
        
        {/* Points and labels */}
        {points.map((point, index) => (
          <React.Fragment key={index}>
            <Circle
              cx={point.x}
              cy={point.y}
              r="4"
              fill={color}
            />
            <SvgText
              x={point.x}
              y={chartHeight + 25}
              fontSize="12"
              fill="#6b7280"
              textAnchor="middle"
            >
              {data[index].day}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Step Tracker</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => setShowSettings(true)}
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Main Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Steps Today</Text>
            <Text style={styles.icon}>👟</Text>
          </View>
          <Text style={styles.statValue}>{steps.toLocaleString()}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
          </View>
          <Text style={styles.statSubtext}>
            Goal: {goalSteps.toLocaleString()} ({Math.round(progressPercentage)}%)
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Calories</Text>
            <Text style={styles.icon}>🔥</Text>
          </View>
          <Text style={styles.statValue}>{calories}</Text>
          <Text style={styles.statSubtext}>kcal burned</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Distance</Text>
            <Text style={styles.icon}>📍</Text>
          </View>
          <Text style={styles.statValue}>{distance.toFixed(2)}</Text>
          <Text style={styles.statSubtext}>kilometers</Text>
        </View>
      </View>

      {/* Control Button */}
      <TouchableOpacity
        style={[styles.trackButton, isTracking && styles.trackButtonActive]}
        onPress={toggleTracking}
      >
        <Text style={styles.trackButtonText}>
          {isTracking ? '⏸ Stop Tracking' : '▶ Start Tracking'}
        </Text>
      </TouchableOpacity>

      {/* Weekly Summary */}
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>📊 Weekly Steps</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <BarChart data={weeklyData} dataKey="steps" color="#6366f1" />
        </ScrollView>
      </View>

      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>🔥 Weekly Calories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <LineChart data={weeklyData} dataKey="calories" color="#f97316" />
        </ScrollView>
      </View>

      {/* Weekly Stats */}
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryTitle}>This Week's Totals</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {weeklyData.reduce((sum, day) => sum + day.steps, 0).toLocaleString()}
            </Text>
            <Text style={styles.summaryLabel}>Total Steps</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {weeklyData.reduce((sum, day) => sum + day.calories, 0)}
            </Text>
            <Text style={styles.summaryLabel}>Total Calories</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {Math.round(weeklyData.reduce((sum, day) => sum + day.steps, 0) / 7).toLocaleString()}
            </Text>
            <Text style={styles.summaryLabel}>Daily Average</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {weeklyData.filter(day => day.steps >= goalSteps).length}/7
            </Text>
            <Text style={styles.summaryLabel}>Goals Met</Text>
          </View>
        </View>
      </View>

      {/* Settings Modal */}
      <Modal
        visible={showSettings}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSettings(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Settings</Text>
            
            <Text style={styles.inputLabel}>Your Weight (kg)</Text>
            <TextInput
              style={styles.input}
              value={userWeight}
              onChangeText={setUserWeight}
              keyboardType="numeric"
              placeholder="70"
            />
            <Text style={styles.inputHelper}>Used to calculate calories burned</Text>

            <TouchableOpacity style={styles.resetButton} onPress={resetToday}>
              <Text style={styles.resetButtonText}>Reset Today's Data</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowSettings(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Real accelerometer data • Calories based on {userWeight}kg
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4ff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  settingsButton: {
    padding: 8,
  },
  settingsIcon: {
    fontSize: 24,
  },
  statsContainer: {
    paddingHorizontal: 20,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  icon: {
    fontSize: 24,
  },
  statValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  statSubtext: {
    fontSize: 12,
    color: '#94a3b8',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4f46e5',
    borderRadius: 4,
  },
  trackButton: {
    backgroundColor: '#4f46e5',
    marginHorizontal: 20,
    marginVertical: 20,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  trackButtonActive: {
    backgroundColor: '#dc2626',
  },
  trackButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  chartContainer: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  summaryContainer: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  summaryItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4f46e5',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  inputHelper: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 20,
  },
  resetButton: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#4f46e5',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
});

export default App;