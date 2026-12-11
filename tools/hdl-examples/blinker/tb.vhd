-- Testbench: measures the LED period
library ieee;
use ieee.std_logic_1164.all;

entity blinker_tb is
end entity blinker_tb;

architecture sim of blinker_tb is
  signal clk : std_logic := '0';
  signal rst : std_logic := '1';
  signal led : std_logic;
begin
  dut: entity work.blinker
    generic map (HALF => 4)
    port map (clk => clk, rst => rst, led => led);

  clk <= not clk after 5 ns;       -- 100 MHz, runs for ever
  rst <= '0' after 20 ns;

  measure: process
    variable t1 : time;
  begin
    wait until rising_edge(led);
    t1 := now;
    wait until rising_edge(led);
    report "LED period = " & integer'image((now - t1) / 1 ns)
      & " ns";
    wait;
  end process;
end architecture sim;
